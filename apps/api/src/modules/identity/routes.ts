import type {} from "@fastify/cookie";
import type {} from "@fastify/rate-limit";
import bcrypt from "bcryptjs";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type pg from "pg";
import { CredentialsSchema, PreferencesSchema } from "@radar/shared";
import type { Me } from "@radar/shared";
import {
  clearFailures, consumeSession, createSession, createUser, findUserByEmail, findUserById,
  recentFailures, recordFailure, revokeSession, updatePreferences,
} from "./repository.ts";
import { ACCESS_TTL_SECONDS, REFRESH_TTL_DAYS, newRefreshToken, signAccessToken, verifyAccessToken } from "./tokens.ts";
import type { AccessClaims } from "./tokens.ts";

const MAX_FAILURES = 5;
const BCRYPT_ROUNDS = 12;
const secure = process.env["NODE_ENV"] === "production";

declare module "fastify" {
  interface FastifyRequest {
    auth: AccessClaims | null;
  }
}

/** Lee el token de la cookie (web) o del encabezado Authorization (móvil). */
async function readAuth(request: FastifyRequest): Promise<AccessClaims | null> {
  const header = request.headers.authorization;
  const token = header?.startsWith("Bearer ") === true ? header.slice(7) : request.cookies["access_token"];
  return token === undefined ? null : verifyAccessToken(token);
}

/** RNF-02: el servidor verifica la sesión y el rol en cada endpoint protegido. */
export function requireUser(role: "user" | "admin" = "user") {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.auth === null) return reply.status(401).send({ error: "Iniciá sesión para continuar" });
    if (role === "admin" && request.auth.role !== "admin") {
      return reply.status(403).send({ error: "No tenés permiso para esto" });
    }
  };
}

async function issueSession(db: pg.Pool, reply: FastifyReply, user: Me) {
  const accessToken = await signAccessToken({ userId: user.id, role: user.role, sector: user.sector });
  const refreshToken = newRefreshToken();
  await createSession(db, user.id, refreshToken);
  // Cookies httpOnly: el JavaScript de la página no las puede leer (protege contra XSS).
  reply
    .setCookie("access_token", accessToken, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: ACCESS_TTL_SECONDS })
    .setCookie("refresh_token", refreshToken, {
      httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: REFRESH_TTL_DAYS * 24 * 3600,
    });
  // El móvil no usa cookies: recibe los tokens en el cuerpo y los guarda en SecureStore.
  return { user, accessToken, refreshToken };
}

function invalid(details: string[]) {
  return { error: "Datos inválidos", details };
}

export function registerIdentityRoutes(app: FastifyInstance, db: pg.Pool): void {
  app.decorateRequest("auth", null);
  app.addHook("onRequest", async (request) => {
    request.auth = await readAuth(request);
  });

  const authLimit = { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } };

  app.post("/auth/register", authLimit, async (request, reply) => {
    const body = CredentialsSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send(invalid(body.error.issues.map((i) => i.message)));
    const user = await createUser(
      db,
      body.data.email,
      await bcrypt.hash(body.data.password, BCRYPT_ROUNDS),
      body.data.sector,
    );
    if (user === null) return reply.status(409).send({ error: "Ya existe una cuenta con ese email" });
    return reply.status(201).send(await issueSession(db, reply, user));
  });

  app.post("/auth/login", authLimit, async (request, reply) => {
    const body = CredentialsSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send(invalid(body.error.issues.map((i) => i.message)));
    const { email, password, sector } = body.data;
    if ((await recentFailures(db, email)) >= MAX_FAILURES) {
      return reply.status(429).send({ error: "Demasiados intentos fallidos. Esperá 15 minutos y probá de nuevo." });
    }
    const found = await findUserByEmail(db, email);
    // Se compara igual aunque el usuario no exista, para no revelar qué emails están registrados.
    const ok = await bcrypt.compare(password, found?.passwordHash ?? "$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali");
    if (found === null || !ok || found.sector !== sector) {
      await recordFailure(db, email);
      return reply.status(401).send({ error: "Email, contraseña o sector incorrectos" });
    }
    await clearFailures(db, email);
    const { passwordHash: _hash, ...user } = found;
    return issueSession(db, reply, user);
  });

  app.post("/auth/refresh", authLimit, async (request, reply) => {
    const fromBody = (request.body as { refreshToken?: unknown } | undefined)?.refreshToken;
    const token = typeof fromBody === "string" ? fromBody : request.cookies["refresh_token"];
    const userId = token === undefined ? null : await consumeSession(db, token);
    const user = userId === null ? null : await findUserById(db, userId);
    if (user === null) return reply.status(401).send({ error: "La sesión venció. Iniciá sesión de nuevo." });
    return issueSession(db, reply, user);
  });

  app.post("/auth/logout", async (request, reply) => {
    const token = request.cookies["refresh_token"];
    if (token !== undefined) await revokeSession(db, token);
    reply.clearCookie("access_token", { path: "/" }).clearCookie("refresh_token", { path: "/" });
    return { ok: true };
  });

  app.get("/me", { preHandler: requireUser() }, async (request, reply) => {
    const user = request.auth === null ? null : await findUserById(db, request.auth.userId);
    if (user === null || user.sector !== request.auth?.sector) {
      return reply.status(401).send({ error: "La sesión no coincide con el sector de la cuenta" });
    }
    return user;
  });

  app.put("/me/preferences", { preHandler: requireUser() }, async (request, reply) => {
    const body = PreferencesSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send(invalid(body.error.issues.map((i) => i.message)));
    return updatePreferences(db, request.auth?.userId ?? 0, body.data);
  });
}
