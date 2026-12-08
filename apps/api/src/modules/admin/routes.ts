import type pg from "pg";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ApproveCompetencySchema, MergeCompetencySchema, RequirementsInputSchema, ReviewJobSchema } from "@radar/shared";
import { requireUser } from "../identity/routes.ts";
import { refreshAnalytics } from "../analytics/repository.ts";
import { dataAudit } from "./audit.ts";
import { collectStatus } from "../status/collect.ts";
import {
  approveCompetency, jobRequirements, listAudit, listImportRuns, listPendingCompetencies, listReviewJobs,
  mergeCompetency, rejectCompetency, replaceRequirements,
} from "./repository.ts";

const IdParams = z.object({ id: z.coerce.number().int().positive() });
const ReviewQuery = z.object({ status: ReviewJobSchema.shape.status.default("needs_review") });

function invalid(issues: z.core.$ZodIssue[]) {
  return { error: "Datos inválidos", details: issues.map((i) => i.message) };
}

/** Rutas del admin (RF-06, HU-03). El rol se verifica en el servidor en cada pedido. */
export function registerAdminRoutes(app: FastifyInstance, db: pg.Pool): void {
  const admin = { preHandler: requireUser("admin") };
  const adminId = (auth: { userId: number } | null) => auth?.userId ?? 0;
  // Los cambios se ven en el panel al refrescar las vistas materializadas.
  const refresh = () => refreshAnalytics(db);

  app.get("/admin/imports", admin, async () => listImportRuns(db, 50));
  app.get("/admin/audit", admin, async () => listAudit(db, 50));
  app.get("/admin/status", admin, async () => collectStatus(db));
  app.get("/admin/data-audit", admin, async () => dataAudit(db));
  app.get("/admin/competencies/pending", admin, async () => listPendingCompetencies(db, 100));

  app.post("/admin/competencies/:id/approve", admin, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    const body = ApproveCompetencySchema.safeParse(request.body);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    try {
      const ok = await approveCompetency(db, adminId(request.auth), params.data.id, body.data);
      if (!ok) return reply.status(404).send({ error: "La competencia no existe o ya estaba aprobada" });
    } catch {
      return reply.status(409).send({ error: "Ya existe una competencia con ese nombre: fusionala en vez de aprobarla" });
    }
    await refresh();
    return { ok: true };
  });

  app.post("/admin/competencies/:id/merge", admin, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    const body = MergeCompetencySchema.safeParse(request.body);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    const ok = await mergeCompetency(db, adminId(request.auth), params.data.id, body.data.intoId);
    if (!ok) return reply.status(404).send({ error: "Alguna de las dos competencias no existe" });
    await refresh();
    return { ok: true };
  });

  app.delete("/admin/competencies/:id", admin, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    const ok = await rejectCompetency(db, adminId(request.auth), params.data.id);
    if (!ok) return reply.status(404).send({ error: "La competencia no existe o ya está aprobada" });
    await refresh();
    return { ok: true };
  });

  app.get("/admin/jobs", admin, async (request, reply) => {
    const query = ReviewQuery.safeParse(request.query);
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    return listReviewJobs(db, query.data.status, 50);
  });

  app.get("/admin/jobs/:id/requirements", admin, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    return jobRequirements(db, params.data.id);
  });

  app.put("/admin/jobs/:id/requirements", admin, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    const body = RequirementsInputSchema.safeParse(request.body);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    const ok = await replaceRequirements(db, adminId(request.auth), params.data.id, body.data);
    if (!ok) return reply.status(404).send({ error: "La oferta no existe" });
    await refresh();
    return jobRequirements(db, params.data.id);
  });
}
