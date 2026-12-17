import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { signAccessToken, verifyAccessToken, verifyAccessTokenSync } from "./tokens.ts";

// Los dos verificadores (jose async y node:crypto sync) tienen que coincidir.
process.env["JWT_SECRET"] = process.env["JWT_SECRET"] ?? "secret-de-prueba-para-los-tokens-del-sector-0123456789";

/** Firma a mano un JWT HS256 para probar algoritmo y vencimiento con una firma válida. */
function signRaw(header: Record<string, unknown>, payload: Record<string, unknown>): string {
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", process.env["JWT_SECRET"] ?? "").update(`${encodedHeader}.${encodedPayload}`).digest("base64url");
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

// Los dos verificadores (jose async y node:crypto sync) tienen que coincidir.
process.env["JWT_SECRET"] = process.env["JWT_SECRET"] ?? "secret-de-prueba-para-los-tokens-del-sector-0123456789";

const claims = { userId: 7, role: "user", sector: "admin" } as const;

describe("verifyAccessTokenSync", () => {
  it("valida lo mismo que el verificador de jose", async () => {
    const token = await signAccessToken(claims);
    expect(verifyAccessTokenSync(token)).toEqual(claims);
    expect(await verifyAccessToken(token)).toEqual(claims);
  });

  it("acepta un token de IT", async () => {
    const token = await signAccessToken({ userId: 1, role: "user", sector: "it" });
    expect(verifyAccessTokenSync(token)?.sector).toBe("it");
  });

  it("rechaza un token alterado", async () => {
    const token = await signAccessToken(claims);
    expect(verifyAccessTokenSync(token + "x")).toBeNull();
  });

  it("rechaza un token con otro algoritmo aunque la firma sea válida", () => {
    const token = signRaw(
      { alg: "HS512", typ: "JWT" },
      { sub: "1", role: "user", sector: "it", exp: Math.floor(Date.now() / 1000) + 60 },
    );
    expect(verifyAccessTokenSync(token)).toBeNull();
  });

  it("rechaza un token vencido aunque la firma sea válida", () => {
    const token = signRaw(
      { alg: "HS256", typ: "JWT" },
      { sub: "1", role: "user", sector: "it", exp: Math.floor(Date.now() / 1000) - 10 },
    );
    expect(verifyAccessTokenSync(token)).toBeNull();
  });

  it("rechaza entradas malformadas", () => {
    expect(verifyAccessTokenSync("no-es-un-jwt")).toBeNull();
  });
});
