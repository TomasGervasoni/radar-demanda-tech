import { createPool } from "../../db/pool.ts";

/** Uso: npm run make-admin -- email@ejemplo.com. Da rol de admin a una cuenta existente. */
const email = process.argv[2];
if (email === undefined) {
  console.error("Indicá el email: npm run make-admin -- email@ejemplo.com");
  process.exit(1);
}
const pool = createPool();
const result = await pool.query("UPDATE app_user SET role = 'admin' WHERE lower(email) = lower($1)", [email]);
console.log(result.rowCount === 1 ? `${email} ahora es admin (vuelve a ingresar para que tome el rol).` : `No existe una cuenta con ${email}.`);
await pool.end();
