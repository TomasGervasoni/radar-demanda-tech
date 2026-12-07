import { createPool } from "../../db/pool.ts";
import { importGetOnBoard } from "./import-getonboard.ts";

// Punto de entrada de `npm run import`. En la etapa 2 se suman las otras fuentes:
// cada una corre aparte para que la caída de una no frene a las demás (HU-01).
const pool = createPool();
try {
  await importGetOnBoard(pool);
} catch {
  process.exitCode = 1;
} finally {
  await pool.end();
}
