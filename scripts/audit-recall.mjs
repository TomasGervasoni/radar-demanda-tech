// Auditoría de recall: compara las tecnologías que extrajo la IA contra una búsqueda de texto de todas las
// tecnologías aprobadas (y sus alias) en 20 ofertas clasificadas al azar. Solo lectura.
import pg from "pg";

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://radar:radar@localhost:5432/radar" });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const techs = (await db.query(
  `SELECT c.id, c.name, coalesce(array_agg(a.alias) FILTER (WHERE a.alias IS NOT NULL), '{}') AS aliases
     FROM competency c LEFT JOIN competency_alias a ON a.competency_id = c.id
    WHERE c.is_approved AND c.type = 'technology' AND lower(c.name) NOT IN ('c','go','r','express','spark','swift','excel','agile') GROUP BY c.id`,
)).rows;
const matchers = techs.map((t) => {
  const names = [t.name.toLowerCase(), ...t.aliases].filter((n) => n.length >= 2);
  const re = new RegExp("(^|[^a-z0-9+#.])(" + names.map(esc).join("|") + ")([^a-z0-9+#]|$)", "i");
  return { id: t.id, name: t.name, re };
});

const sample = (await db.query(
  `SELECT j.id, j.title, j.description FROM mv_classified_job m JOIN job j ON j.id = m.job_id
    ORDER BY random() LIMIT ${Number(process.argv[2] ?? 20)}`,
)).rows;

let found = 0, hit = 0;
const missed = new Map();
const perJob = [];
for (const j of sample) {
  const text = (j.title + " " + j.description).slice(0, 20000);
  const inText = matchers.filter((m) => m.re.test(text));
  const ex = new Set((await db.query(
    `SELECT DISTINCT o.competency_id FROM requirement r JOIN requirement_option o ON o.requirement_id = r.id WHERE r.job_id = $1`, [j.id],
  )).rows.map((r) => r.competency_id));
  const miss = inText.filter((m) => !ex.has(m.id));
  found += inText.length;
  hit += inText.length - miss.length;
  for (const m of miss) missed.set(m.name, (missed.get(m.name) ?? 0) + 1);
  perJob.push({ id: j.id, title: j.title.slice(0, 50), enTexto: inText.length, extraidas: inText.length - miss.length, faltan: miss.map((m) => m.name) });
}
console.log(JSON.stringify({ ofertas: sample.length, tecnologiasEnTexto: found, extraidas: hit, recall: Math.round((100 * hit) / Math.max(1, found)) + "%" }));
console.log("Más salteadas:", [...missed].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([n, c]) => n + " " + c).join(", "));
for (const p of perJob) console.log(p.id, p.title, p.extraidas + "/" + p.enTexto, p.faltan.length ? "faltan: " + p.faltan.join(", ") : "");
await db.end();
