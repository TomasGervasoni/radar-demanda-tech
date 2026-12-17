import type { FastifyRequest } from "fastify";
import type { Sector } from "@radar/shared";
import { verifyAccessTokenSync } from "./tokens.ts";
import type { AccessClaims } from "./tokens.ts";

/**
 * Sesión validada de un pedido: sale del token de la cookie (web) o del encabezado
 * Authorization (móvil). El sector viaja firmado en el token, así que el servidor nunca
 * toma el sector de un parámetro libre del cliente.
 */

/** Lee el valor de una cookie del encabezado "Cookie" (sin depender del plugin de cookies). */
function cookieValue(header: string | undefined, name: string): string | undefined {
  if (header === undefined) return undefined;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    return decodeURIComponent(part.slice(separator + 1).trim());
  }
  return undefined;
}

/** Datos del token de acceso si es válido; null si no hay sesión o el token venció. */
export function readSession(request: FastifyRequest): AccessClaims | null {
  const header = request.headers.authorization;
  const bearer = header?.startsWith("Bearer ") === true ? header.slice(7) : undefined;
  const token = bearer ?? cookieValue(request.headers.cookie, "access_token");
  if (token === undefined || token === "") return null;
  return verifyAccessTokenSync(token);
}

/**
 * Sector del pedido: el de la sesión validada. Sin sesión se responde IT, que es lo que
 * muestran las páginas públicas (las de Administración exigen iniciar sesión).
 */
export function requestSector(request: FastifyRequest): Sector {
  return readSession(request)?.sector ?? "it";
}
