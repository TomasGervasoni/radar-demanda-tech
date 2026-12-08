import type pg from "pg";
import type { FastifyInstance } from "fastify";
import { AskInputSchema } from "@radar/shared";
import { requireUser } from "../identity/routes.ts";
import { answerQuestion } from "./answer.ts";
import { searchJobs } from "./search.ts";

/**
 * RAG sobre las ofertas guardadas: busca las más relevantes (texto completo de Postgres) y, si hay clave de Gemini,
 * le pide a un LLM que responda SOLO con ellas. Exige sesión y tiene un tope bajo por IP: la clave gratuita tiene cuota.
 */
export function registerRagRoutes(app: FastifyInstance, db: pg.Pool): void {
  app.post("/ask", { preHandler: requireUser(), config: { rateLimit: { max: 10, timeWindow: "1 minute" } } }, async (request, reply) => {
    const body = AskInputSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: "Datos inválidos", details: body.error.issues.map((i) => i.message) });
    const jobs = await searchJobs(db, body.data.question);
    const model = process.env["GEMINI_MODEL"];
    return answerQuestion(body.data.question, jobs, { apiKey: process.env["GEMINI_API_KEY"], ...(model === undefined || model === "" ? {} : { model }) });
  });
}
