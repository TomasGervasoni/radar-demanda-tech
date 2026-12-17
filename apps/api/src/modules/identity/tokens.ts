import { createHash, randomBytes } from "node:crypto";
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

export function newRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
