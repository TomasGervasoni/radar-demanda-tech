import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import { buildApp } from "./app.ts";
import { registerAdminRoutes } from "./modules/admin/routes.ts";
import { registerIdentityRoutes } from "./modules/identity/routes.ts";
import { registerRecommendationRoutes } from "./modules/recommendation/routes.ts";
import { createPool } from "./db/pool.ts";
import { educationReport } from "./modules/analytics/education.ts";
import { dataStatus, ranking, trend, wildcardProfile } from "./modules/analytics/repository.ts";
import { listJobs } from "./modules/ingestion/repository.ts";

const pool = createPool();
const corsOrigins = (process.env["CORS_ORIGINS"] ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);
if (corsOrigins.includes("*")) {
  throw new Error("CORS_ORIGINS no puede incluir el comodín '*'");
}

const app = buildApp({
  listJobs: (params, sector) => listJobs(pool, params, sector),
  wildcardProfile: (filter, sector) => wildcardProfile(pool, filter, sector),
  education: (filter, sector) => educationReport(pool, filter, sector),
  ranking: (filter, limit, sector) => ranking(pool, filter, limit, sector),
  trend: (id, filter, sector) => trend(pool, id, filter, sector),
  dataStatus: (sector) => dataStatus(pool, sector),
}, { corsOrigins });
// Cookies para la sesión web y límite de intentos solo en las rutas que lo piden (global: false).
await app.register(cookie);
await app.register(rateLimit, { global: true, max: 300, timeWindow: "1 minute" }); // tope general por IP; login/registro tienen uno más estricto
registerIdentityRoutes(app, pool);
registerRecommendationRoutes(app, pool);
registerAdminRoutes(app, pool);

const port = Number(process.env["PORT"] ?? process.env["API_PORT"] ?? 3000); // PORT lo define la nube (Render)

await app.listen({ port, host: "0.0.0.0" });
console.log(`API escuchando en http://localhost:${port}`);
