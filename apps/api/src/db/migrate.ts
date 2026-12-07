import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPool } from "./pool.ts";

/**
 * Aplica en orden los archivos de db/migrations que todavía no se aplicaron.
 * Cada migración corre dentro de una transacción: o se aplica entera o nada.
 */
const migrationsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../db/migrations");

async function main(): Promise<void> {
  const pool = createPool();
  try {
    await pool.query(
      "CREATE TABLE IF NOT EXISTS schema_migration (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
    );
    const applied = new Set(
      (await pool.query<{ name: string }>("SELECT name FROM schema_migration")).rows.map((r) => r.name),
    );
    const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
    const pending = files.filter((f) => !applied.has(f));
    console.log(`Migraciones: ${files.length} en total, ${pending.length} pendientes.`);

    for (const file of pending) {
      const sql = await readFile(path.join(migrationsDir, file), "utf8");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO schema_migration (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`  ✓ ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`Falló la migración ${file}`, { cause: error });
      } finally {
        client.release();
      }
    }
    console.log("Base de datos al día.");
  } finally {
    await pool.end();
  }
}

await main();
