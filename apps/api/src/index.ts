import { buildApp } from "./app.ts";
import { createPool } from "./db/pool.ts";
import { listJobs } from "./modules/ingestion/repository.ts";

const pool = createPool();
const app = buildApp({ listJobs: (params) => listJobs(pool, params) });
const port = Number(process.env["API_PORT"] ?? 3000);

await app.listen({ port, host: "0.0.0.0" });
console.log(`API escuchando en http://localhost:${port} (GET /health, GET /jobs)`);
