import { createPool } from "../../db/pool.ts";

/**
 * Uso: npm run seed-profile -- email@ejemplo.com
 * Carga en una cuenta EXISTENTE el nivel y las competencias del CV de Tomás (solo para desarrollo local).
 * Cada nombre debe existir y estar aprobado en el catálogo: lo que falte se informa, no se inventa.
 */
const SENIORITY = "junior";
const COMPETENCIES = [
  "JavaScript", "Node.js", "Express", "REST APIs", "SQL", "PostgreSQL", "SQL Server", "MySQL", "Excel",
  "Docker", "Git", "Linux", "C#", "Python", "Scrum", "Agile",
  "Pensamiento analítico", "Aprendizaje continuo",
  "Portfolio", "GitHub", "Proyectos demostrables",
];

const email = process.argv[2];
if (email === undefined) {
  console.error("Indicá el email: npm run seed-profile -- email@ejemplo.com");
  process.exit(1);
}
const pool = createPool();
try {
  const user = await pool.query<{ id: number }>("SELECT id FROM app_user WHERE lower(email) = lower($1)", [email]);
  const userId = user.rows[0]?.id;
  if (userId === undefined) {
    console.error(`No existe una cuenta con ${email}: registrala primero en la app o la web.`);
    process.exit(1);
  }
  await pool.query("UPDATE app_user SET seniority = $2 WHERE id = $1", [userId, SENIORITY]);
  const found = await pool.query<{ id: number; name: string }>(
    "SELECT id, name FROM competency WHERE is_approved AND name = ANY($1::text[])",
    [COMPETENCIES],
  );
  for (const c of found.rows) {
    await pool.query("INSERT INTO user_competency (user_id, competency_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [userId, c.id]);
  }
  const missing = COMPETENCIES.filter((n) => !found.rows.some((r) => r.name === n));
  console.log(`Cargadas ${found.rows.length} competencias y nivel ${SENIORITY}.`);
  if (missing.length > 0) console.log(`No están en el catálogo: ${missing.join(", ")}`);
} finally {
  await pool.end();
}
