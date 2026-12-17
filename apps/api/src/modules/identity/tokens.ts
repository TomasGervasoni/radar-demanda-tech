import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import type { Sector } from "@radar/shared";

/**
 * Tokens de sesión (RNF-01):
 * - acceso: JWT firmado, corto (15 min). Dice quién sos, tu rol y tu sector, sin consultar la base.
 * - renovación: valor aleatorio largo (30 días). En la base se guarda solo su hash y se puede revocar.
 */
export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_DAYS = 30;

export interface AccessClaims {
  userId: number;
  role: "user" | "admin";
  sector: Sector;
}

function secret(): Uint8Array {
  const value = process.env["JWT_SECRET"];
  if (value === undefined || value.length < 32) {
    throw new Error("JWT_SECRET falta o es muy corto (mínimo 32 caracteres). Revisá .env.");
  }
  return new TextEncoder().encode(value);
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ role: claims.role, sector: claims.sector })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(claims.userId))
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(secret());
}

/** Devuelve los datos del token o null si es inválido o venció. */
export async function verifyAccessToken(token: string): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    const role = payload["role"];
    const sector = payload["sector"];
    if (!Number.isInteger(userId) || (role !== "user" && role !== "admin")) return null;
    if (sector !== "it" && sector !== "admin") return null;
    return { userId, role, sector };
  } catch {
    return null;
  }
}

/**
 * Lo mismo que verifyAccessToken pero síncrono (HMAC-SHA256 con node:crypto).
 * Sirve para los puntos donde se resuelve el sector del pedido sin `await` (helpers de ruta).
 * Verifica la firma, el algoritmo (solo HS256, como al firmar), el vencimiento y los claims.
 */
export function verifyAccessTokenSync(token: string): AccessClaims | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    if (encodedHeader === undefined || encodedPayload === undefined || encodedSignature === undefined) return null;

    const header: unknown = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8"));
    if (typeof header !== "object" || header === null || !("alg" in header) || header.alg !== "HS256") return null;

    const expected = createHmac("sha256", secret()).update(`${encodedHeader}.${encodedPayload}`).digest();
    const signature = Buffer.from(encodedSignature, "base64url");
    if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return null;

    const payload: unknown = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (typeof payload !== "object" || payload === null) return null;
    const exp = "exp" in payload && typeof payload.exp === "number" ? payload.exp : 0;
    if (exp <= Math.floor(Date.now() / 1000)) return null;

    const userId = Number("sub" in payload ? payload.sub : undefined);
    const role = "role" in payload ? payload.role : undefined;
    const sector = "sector" in payload ? payload.sector : undefined;
    if (!Number.isInteger(userId) || (role !== "user" && role !== "admin")) return null;
    if (sector !== "it" && sector !== "admin") return null;
    return { userId, role, sector };
  } catch {
    return null;
  }
}

export function newRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
