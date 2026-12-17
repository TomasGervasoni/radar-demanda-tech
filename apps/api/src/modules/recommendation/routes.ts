import type pg from "pg";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  ApplyResultsSchema,
  CvImportInputSchema,
  StatsFilterSchema,
  TITLE_ACCEPTS_STUDENTS,
  TITLE_REQUIRED,
  TrackingStatusSchema,
  userYears,
  UserCompetenciesInputSchema,
} from "@radar/shared";
import type { Me } from "@radar/shared";
import { requireUser } from "../identity/routes.ts";
import { findUserById } from "../identity/repository.ts";
import { requestSector } from "../identity/session.ts";
import { wildcardProfile } from "../analytics/repository.ts";
import { rolesReport } from "../analytics/roles.ts";
import { rankRoleFits } from "./role-fit.ts";
import { buildProgress } from "./progress.ts";
import {
  addUserCompetenciesByName,
  applyResults,
  approvedNames,
  compatibleJobsByRole,
  feed,
  listUserCompetencies,
  replaceUserCompetencies,
  searchCompetencies,
  setTracking,
  unlocks,
} from "./repository.ts";

const SearchQuery = z.object({ q: z.string().trim().min(1).max(40), limit: z.coerce.number().int().min(1).max(20).default(10) });
const PageQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  status: TrackingStatusSchema.optional(),
});
const TrackingBody = z.object({ status: TrackingStatusSchema.nullable() });
const JobParams = z.object({ jobId: z.coerce.number().int().positive() });

const SESSION_SECTOR_ERROR = "La sesión no coincide con el sector de la cuenta";

function invalid(issues: z.core.$ZodIssue[]) {
  return { error: "Datos inválidos", details: issues.map((i) => i.message) };
}

export function registerRecommendationRoutes(app: FastifyInstance, db: pg.Pool): void {
  const auth = { preHandler: requireUser() };
  const accountForRequest = async (request: FastifyRequest): Promise<Me | null> => {
    const claims = request.auth;
    if (claims === null) return null;
    const user = await findUserById(db, claims.userId);
    return user === null || user.sector !== claims.sector ? null : user;
  };

  app.get("/competencies", async (request, reply) => {
    const query = SearchQuery.safeParse(request.query);
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    return searchCompetencies(db, query.data.q, query.data.limit, await requestSector(request));
  });

  app.get("/stats/roles", async (request) => rolesReport(db, undefined, await requestSector(request)));

  app.get("/me/role-fit", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const owned = await listUserCompetencies(db, user.id, user.sector);
    const { roles } = await rolesReport(db, undefined, user.sector);
    const names = new Set(owned.map((o) => o.competency.name));
    if (owned.length === 0) return { hasCompetencies: false, fits: [] };
    // Ofertas reales de cada rol que el usuario ya cumple al 100%: si hay alguna, está listo para postularse a ese rol.
    const compatible = await compatibleJobsByRole(db, user, user.sector);
    const fits = rankRoleFits(roles, names).map((f) => ({ ...f, compatibleJobs: compatible.get(f.slug) ?? 0 }));
    return { hasCompetencies: true, fits };
  });

  app.get("/competencies/names", async (request) => approvedNames(db, await requestSector(request)));

  app.post("/me/competencies/from-cv", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const body = CvImportInputSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    return addUserCompetenciesByName(db, user.id, body.data.names, body.data.preview === true, user.sector);
  });

  app.get("/me/competencies", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    return listUserCompetencies(db, user.id, user.sector);
  });

  app.put("/me/competencies", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const body = UserCompetenciesInputSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    await replaceUserCompetencies(db, user.id, body.data, user.sector);
    return listUserCompetencies(db, user.id, user.sector);
  });

  app.get("/me/feed", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const query = PageQuery.safeParse(request.query);
    if (!query.success) return reply.status(400).send(invalid(query.error.issues));
    const owned = await listUserCompetencies(db, user.id, user.sector);
    const result = await feed(db, user, query.data.limit, query.data.offset, query.data.status ?? null, user.sector);
    // Con formación o experiencia cargada, los avisos dicen qué significan para él (nunca descuentan el %).
    const hasDegree = owned.some((o) => o.competency.name === "Título universitario");
    const years = userYears(owned.map((o) => o.competency.name));
    const personal: Record<string, string> = {
      [TITLE_ACCEPTS_STUDENTS]: `${TITLE_ACCEPTS_STUDENTS} ✓ (podés postularte cursando)`,
      [TITLE_REQUIRED]: `${TITLE_REQUIRED} (si todavía estás cursando, esta no la cubrís)`,
    };
    const items = result.items.map((i) => ({
      ...i,
      notCompared: i.notCompared.map((n) => {
        if (n === "años de experiencia" && years > 0) {
          const asked = i.yearsAsked ?? null;
          if (asked === null) return n;
          return asked <= years ? `pide ${asked}+ años de experiencia ✓ (tenés ${years}+)` : `pide ${asked}+ años de experiencia (tenés ${years}+)`;
        }
        return hasDegree ? (personal[n] ?? n) : n;
      }),
    }));
    return { hasCompetencies: owned.length > 0, ...result, items };
  });

  // Resultados que devolvió la IA del usuario (ver buildApplyPrompt en @radar/shared). Sin APIs ni credenciales.
  app.post("/me/applications", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const body = ApplyResultsSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    return applyResults(db, user.id, body.data.results, user.sector);
  });

  app.get("/me/progress", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const filter = StatsFilterSchema.safeParse(request.query);
    if (!filter.success) return reply.status(400).send(invalid(filter.error.issues));
    const [wildcard, owned, steps] = await Promise.all([
      wildcardProfile(db, filter.data, user.sector),
      listUserCompetencies(db, user.id, user.sector),
      unlocks(db, user, user.sector),
    ]);
    return buildProgress(wildcard, new Set(owned.map((o) => o.competency.id)), steps);
  });

  app.put("/me/tracking/:jobId", auth, async (request, reply) => {
    const user = await accountForRequest(request);
    if (user === null) return reply.status(401).send({ error: SESSION_SECTOR_ERROR });
    const params = JobParams.safeParse(request.params);
    const body = TrackingBody.safeParse(request.body);
    if (!params.success) return reply.status(400).send(invalid(params.error.issues));
    if (!body.success) return reply.status(400).send(invalid(body.error.issues));
    const saved = await setTracking(db, user.id, params.data.jobId, body.data.status, user.sector);
    if (!saved) return reply.status(404).send({ error: "La oferta no existe en este sector" });
    return { ok: true };
  });
}
