import { z } from "zod";
import { TrackingStatusSchema, type FeedItem } from "@radar/shared";

/**
 * Funcionamiento sin conexión (RF-16). Recibe el almacenamiento por parámetro (en la app es
 * AsyncStorage) para poder probarlo sin teléfono.
 */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const QUEUE_KEY = "radar.tracking-queue";

/** Guarda la última respuesta buena de la API con su fecha, para mostrarla sin conexión. */
export async function saveCache(store: KeyValueStore, key: string, data: unknown): Promise<void> {
  await store.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), data }));
}

export async function readCache<T>(
  store: KeyValueStore, key: string, schema: { parse(data: unknown): T },
): Promise<{ data: T; savedAt: string } | null> {
  const raw = await store.getItem(key);
  if (raw === null) return null;
  try {
    const parsed = z.object({ savedAt: z.string(), data: z.unknown() }).parse(JSON.parse(raw));
    return { data: schema.parse(parsed.data), savedAt: parsed.savedAt };
  } catch {
    return null; // caché vieja o corrupta: se ignora
  }
}

const TrackingChangeSchema = z.object({ jobId: z.number().int(), status: TrackingStatusSchema.nullable() });
export type TrackingChange = z.infer<typeof TrackingChangeSchema>;

export async function readQueue(store: KeyValueStore): Promise<TrackingChange[]> {
  const raw = await store.getItem(QUEUE_KEY);
  if (raw === null) return [];
  const parsed = z.array(TrackingChangeSchema).safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : [];
}

/** Encola un cambio de seguimiento hecho sin conexión. Por oferta queda solo el último. */
export async function enqueue(store: KeyValueStore, change: TrackingChange): Promise<number> {
  const queue = (await readQueue(store)).filter((c) => c.jobId !== change.jobId);
  queue.push(change);
  await store.setItem(QUEUE_KEY, JSON.stringify(queue));
  return queue.length;
}

/**
 * Envía la cola en orden. Si falla la red se detiene y conserva lo que falta; si la API
 * rechaza un cambio (4xx) lo descarta, porque reintentarlo no lo va a arreglar.
 */
export async function flushQueue(
  store: KeyValueStore, send: (change: TrackingChange) => Promise<void>, isNetworkError: (error: unknown) => boolean,
): Promise<{ sent: number; pending: number }> {
  const queue = await readQueue(store);
  let sent = 0;
  let index = 0;
  for (; index < queue.length; index++) {
    const change = queue[index];
    if (change === undefined) continue;
    try {
      await send(change);
      sent++;
    } catch (error) {
      if (isNetworkError(error)) break;
    }
  }
  const rest = queue.slice(index);
  await store.setItem(QUEUE_KEY, JSON.stringify(rest));
  return { sent, pending: rest.length };
}

/** RF-17: ofertas compatibles al 100% que todavía no se avisaron. */
export function newCompatible(items: FeedItem[], alreadyNotified: ReadonlySet<number>): FeedItem[] {
  return items.filter((i) => i.coverage === 100 && !alreadyNotified.has(i.job.id));
}
