import { z } from "zod";
import { MeSchema } from "@radar/shared";

/**
 * Llamadas a la API desde el navegador. Van a /api/*, que Next reescribe hacia la API
 * (mismo origen: las cookies httpOnly de la sesión viajan solas y no hace falta CORS).
 * Si el access token venció (401), se pide uno nuevo con el refresh token y se reintenta una vez.
 */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const AuthResponseSchema = z.object({ user: MeSchema });
export const OkSchema = z.object({ ok: z.literal(true) });

interface Parser<T> {
  parse(data: unknown): T;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    // La respuesta no era JSON: usamos el mensaje genérico.
  }
  return `Algo salió mal (${response.status}). Probá de nuevo.`;
}

export async function apiFetch<T>(path: string, schema: Parser<T>, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
    if (response.status === 401 && !path.startsWith("/api/auth/")) {
      const refreshed = await fetch("/api/auth/refresh", { method: "POST" });
      if (refreshed.ok) response = await fetch(path, init);
    }
  } catch {
    throw new ApiError("Sin conexión con el servidor. Revisá tu conexión y reintentá.", 0);
  }
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status);
  return schema.parse(await response.json());
}
