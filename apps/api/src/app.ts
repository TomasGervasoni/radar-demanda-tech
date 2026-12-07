import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { JobListItem } from "@radar/shared";
import type { ListJobsParams } from "./modules/ingestion/repository.ts";

/** Lo que la API necesita de afuera. Se inyecta para poder testear sin base de datos. */
export interface AppDeps {
  listJobs: (params: ListJobsParams) => Promise<{ total: number; items: JobListItem[] }>;
}

const ListJobsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/jobs", async (request, reply) => {
    const query = ListJobsQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.status(400).send({
        error: "Parámetros inválidos",
        details: query.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      });
    }
    const { total, items } = await deps.listJobs(query.data);
    return { total, limit: query.data.limit, offset: query.data.offset, items };
  });

  return app;
}
