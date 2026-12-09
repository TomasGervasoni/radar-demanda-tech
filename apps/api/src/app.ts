import Fastify from "fastify";
import cors from "@fastify/cors";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { StatsFilterSchema } from "@radar/shared";
import type { DataStatus, EducationReport, JobListItem, Ranking, StatsFilter, Trend, WildcardProfile } from "@radar/shared";
import type { ListJobsParams } from "./modules/ingestion/repository.ts";
import { cached, createTtlCache } from "./modules/analytics/ttl-cache.ts";

/** Lo que la API necesita de afuera. Se inyecta para poder testear sin base de datos. */
export interface AppDeps {
  listJobs: (params: ListJobsParams) => Promise<{ total: number; items: JobListItem[] }>;
  wildcardProfile: (filter: StatsFilter) => Promise<WildcardProfile>;
  ranking: (filter: StatsFilter, limit: number) => Promise<Ranking>;
  education?: (filter: StatsFilter) => Promise<EducationReport>;
  trend: (competencyId: number, filter: StatsFilter) => Promise<Trend | null>;
  dataStatus: () => Promise<DataStatus>;
}

export interface BuildAppOptions {
  cacheTtlMs?: number;
  corsOrigins?: string[];
}

const RankingQuerySchema = StatsFilterSchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

/** Respuesta 400 con mensajes claros (heurística 9: ayudar a reconocer el error). */
function invalid(issues: z.core.$ZodIssue[]) {
  return { error: "Parámetros inválidos", details: issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
}

const ListJobsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export function buildApp(deps: AppDeps, options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: false, trustProxy: true }); // detrás del proxy de Render/Vercel la IP real viene en X-Forwarded-For
  if (options.corsOrigins !== undefined && options.corsOrigins.length > 0) {
    app.register(cors, {
      origin: options.corsOrigins,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    });
  }
  const publicCache = createTtlCache<unknown>(options.cacheTtlMs ?? 12 * 60 * 60 * 1000);
  const cacheResponse = (key: string, loader: () => Promise<unknown>) => cached(publicCache, key, loader);
  const cacheHeader = "public, s-maxage=43200, stale-while-revalidate=86400"; // los datos públicos se refrescan cada 12 horas

  // Los errores internos (500) nunca muestran su detalle al cliente (podría revelar consultas o rutas): se registra en el servidor.
  app.setErrorHandler((error, _request, reply) => {
    const status = typeof error === "object" && error !== null && "statusCode" in error && typeof error.statusCode === "number" ? error.statusCode : 500;
    if (status >= 500) {
      console.error(error);
      return reply.status(500).send({ error: "Error interno del servidor" });
    }
    return reply.status(status).send({ error: error instanceof Error ? error.message : "Solicitud inválida" });
  });

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/jobs", async (request, reply) => {
    const query = ListJobsQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.status(400).send(invalid(query.error.issues));
    }
    const { total, items } = await deps.listJobs(query.data);
    return { total, limit: query.data.limit, offset: query.data.offset, items };
  });

  // Panel público (módulo de Analítica).
  app.get("/stats/education", async (request, reply) => {
    const query = StatsFilterSchema.safeParse(request.query);
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    if (deps.education === undefined) return reply.status(501).send({ error: "No disponible" });
    reply.header("Cache-Control", cacheHeader);
    return cacheResponse(request.url, () => deps.education?.(query.data) ?? Promise.resolve(null));
  });

  app.get("/stats/wildcard-profile", async (request, reply) => {
    const query = StatsFilterSchema.safeParse(request.query);
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    reply.header("Cache-Control", cacheHeader);
    return cacheResponse(request.url, () => deps.wildcardProfile(query.data));
  });

  app.get("/stats/ranking", async (request, reply) => {
    const query = RankingQuerySchema.safeParse(request.query);
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    const { limit, ...filter } = query.data;
    reply.header("Cache-Control", cacheHeader);
    return cacheResponse(request.url, () => deps.ranking(filter, limit));
  });

  app.get("/stats/trend/:competencyId", async (request, reply) => {
    const params = z.object({ competencyId: z.coerce.number().int().positive() }).safeParse(request.params);
    const query = StatsFilterSchema.safeParse(request.query);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    const result = await cacheResponse(request.url, () => deps.trend(params.data.competencyId, query.data));
    if (result === null) return reply.status(404).send({ error: "No existe esa competencia" });
    reply.header("Cache-Control", cacheHeader);
    return result;
  });

  app.get("/stats/status", async (request, reply) => {
    reply.header("Cache-Control", cacheHeader);
    return cacheResponse(request.url, deps.dataStatus);
  });

  return app;
}
