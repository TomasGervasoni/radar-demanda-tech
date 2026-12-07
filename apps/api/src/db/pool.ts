import pg from "pg";

/** Pool de conexiones a PostgreSQL: reutiliza conexiones en vez de abrir una por consulta. */
export function createPool(): pg.Pool {
  const connectionString = process.env["DATABASE_URL"];
  if (connectionString === undefined || connectionString === "") {
    throw new Error("Falta DATABASE_URL. Copiá .env.example a .env.");
  }
  return new pg.Pool({ connectionString });
}
