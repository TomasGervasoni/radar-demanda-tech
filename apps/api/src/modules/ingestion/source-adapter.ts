import type { JobInput, Sector, SourceSlug } from "@radar/shared";

export const USER_AGENT = "RadarDemandaTech/0.1 (proyecto de portfolio)";

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${url}`);
  return response.json();
}

/**
 * Contrato que cumple cada fuente. El importador genérico no conoce ninguna API:
 * solo pide páginas de ofertas crudas y las convierte con `toJobInput`.
 */
export interface SourceAdapter {
  slug: SourceSlug;
  /** Sector laboral de todas las ofertas que trae esta fuente. */
  sector: Sector;
  /** Entrega las ofertas crudas de a páginas, respetando los límites de la fuente. */
  fetchPages(log: (msg: string) => void): AsyncGenerator<unknown[]>;
  /** Convierte una oferta cruda a nuestra forma; null si no es válida o no corresponde a la fuente. */
  toJobInput(raw: unknown): JobInput | null;
}
