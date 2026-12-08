import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { z } from "zod";
import { MeSchema } from "@radar/shared";

/**
 * Cliente de la API para el móvil. A diferencia de la web no hay cookies: los tokens viajan
 * en el header Authorization y se guardan cifrados en SecureStore (Keychain / Keystore).
 */
/**
 * Dirección de la API. Si no se configuró EXPO_PUBLIC_API_URL, en desarrollo se usa la misma PC que
 * sirve la app (Expo Go conoce su IP en hostUri), así no hay que fijar ni reiniciar nada.
 */
function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured !== undefined && configured !== "") return configured;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host !== undefined && host !== "" ? `http://${host}:3000` : "http://10.0.2.2:3000";
}

export const API_URL = resolveApiUrl();

const ACCESS = "radar.access";
const REFRESH = "radar.refresh";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const AuthResponseSchema = z.object({ user: MeSchema, accessToken: z.string(), refreshToken: z.string() });
export const OkSchema = z.object({ ok: z.literal(true) });

interface Parser<T> {
  parse(data: unknown): T;
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await SecureStore.setItemAsync(ACCESS, accessToken);
  await SecureStore.setItemAsync(REFRESH, refreshToken);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS);
  await SecureStore.deleteItemAsync(REFRESH);
}

export const hasSession = async () => (await SecureStore.getItemAsync(REFRESH)) !== null;

/** Pide un access token nuevo con el refresh token (que también rota). */
async function refresh(): Promise<boolean> {
  const token = await SecureStore.getItemAsync(REFRESH);
  if (token === null) return false;
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken: token }),
  });
  if (!response.ok) return false;
  const body = AuthResponseSchema.safeParse(await response.json());
  if (!body.success) return false;
  await saveTokens(body.data.accessToken, body.data.refreshToken);
  return true;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    // La respuesta no era JSON.
  }
  return `Algo salió mal (${response.status}).`;
}

/** Reintentos de lectura cuando el servidor no responde (por ejemplo, mientras se reinicia): se avisa en pantalla. */
const RETRY_DELAYS_MS = [1500, 3000, 5000];
let reconnecting = 0;
const reconnectListeners = new Set<() => void>();
export const isReconnecting = () => reconnecting > 0;
export function subscribeReconnecting(listener: () => void): () => void {
  reconnectListeners.add(listener);
  return () => { reconnectListeners.delete(listener); };
}
function setReconnecting(delta: number): void {
  reconnecting += delta;
  for (const listener of reconnectListeners) listener();
}

export async function apiFetch<T>(path: string, schema: Parser<T>, init: RequestInit = {}): Promise<T> {
  const send = async () => {
    const token = await SecureStore.getItemAsync(ACCESS);
    const headers = new Headers(init.headers);
    if (token !== null) headers.set("authorization", `Bearer ${token}`);
    if (init.body !== undefined) headers.set("content-type", "application/json");
    return fetch(`${API_URL}${path}`, { ...init, headers });
  };
  let response: Response;
  try {
    response = await send();
    if (response.status === 401 && !path.startsWith("/auth/") && (await refresh())) response = await send();
  } catch {
    // Solo las lecturas (GET) se reintentan solas: reintentar un envío podría duplicarlo.
    const isRead = init.method === undefined || init.method === "GET";
    let recovered: Response | null = null;
    if (isRead) {
      setReconnecting(1);
      try {
        for (const delay of RETRY_DELAYS_MS) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          try {
            recovered = await send();
            break;
          } catch {
            // se sigue intentando
          }
        }
      } finally {
        setReconnecting(-1);
      }
    }
    if (recovered === null) throw new ApiError("Sin conexión con el servidor.", 0);
    response = recovered;
  }
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status);
  return schema.parse(await response.json());
}
