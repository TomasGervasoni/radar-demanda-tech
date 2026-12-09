import { createPool } from "../../db/pool.ts";
import { loadMatchers } from "./enrich.ts";
import { detectEnglish, findAlternatives, refineKind } from "./refine.ts";

const pool = createPool();
const dryRun = process.argv.includes("--dry-run");
const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const limitText = limitArg?.slice("--limit=".length);
const limit = limitText === undefined ? null : Number(limitText);
if (limit !== null && (!Number.isInteger(limit) || limit < 0)) throw new Error("--limit debe ser un entero no negativo");
const stats = { reviewed: 0, english: 0, alternatives: 0, tools: 0, kinds: 0 };
try {
  const matchers = await loadMatchers(pool);
  // Las competencias que aprobó la migración 0017 por frecuencia incluyen nombres genéricos ("Cloud", "Security", "Web"):
  // buscarlas en el texto de todas las ofertas agregaría ruido. Esas solo cuentan si la IA las extrajo; las alternativas
  // ("Katalon o Selenium") sí las pueden usar porque están ancladas por el "o".
  const frequent = new Set((await pool.query<{ competency_id: number }>("SELECT competency_id FROM competency_aprobadas_0017")).rows.map((r) => r.competency_id));
  const englishRow = await pool.query<{ id: number }>("SELECT id FROM competency WHERE name = 'Inglés' AND is_approved LIMIT 1");
  const englishId = englishRow.rows[0]?.id;
  if (englishId === undefined) console.warn("No existe la competencia aprobada 'Inglés'; se omite ese requisito.");
  const jobs = await pool.query<{ id: number; title: string; description: string }>(
    `SELECT id, title, description FROM job WHERE classification_status = 'classified' ORDER BY id${limit === null ? "" : " LIMIT $1"}`,
    limit === null ? [] : [limit],
  );
  for (const job of jobs.rows) {
    stats.reviewed++;
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const text = `${job.title}\n${job.description.slice(0, 20000)}`;
      const english = detectEnglish(text);
      const englishPresent = await client.query<{ present: boolean }>(
        "SELECT EXISTS (SELECT 1 FROM requirement r JOIN requirement_option o ON o.requirement_id = r.id WHERE r.job_id = $1 AND o.competency_id = $2) AS present",
        [job.id, englishId ?? -1],
      );
      if (english.found && englishId !== undefined && !englishPresent.rows[0]?.present) {
        if (!dryRun) {
          const inserted = await client.query<{ id: number }>("INSERT INTO requirement (job_id, kind) VALUES ($1, $2) RETURNING id", [job.id, english.kind]);
          const id = inserted.rows[0]?.id;
          if (id !== undefined) await client.query("INSERT INTO requirement_option (requirement_id, competency_id) VALUES ($1, $2)", [id, englishId]);
        }
        stats.english++;
      }

      const presentResult = await client.query<{ requirement_id: number; competency_id: number; kind: "required" | "nice_to_have" }>(
        `SELECT r.id AS requirement_id, o.competency_id, r.kind FROM requirement r JOIN requirement_option o ON o.requirement_id = r.id WHERE r.job_id = $1 ORDER BY r.id`, [job.id],
      );
      const present = presentResult.rows;
      const byId = new Map(present.map((row) => [row.competency_id, row]));
      for (const group of findAlternatives(text, matchers)) {
        const rows = group.flatMap((id) => { const row = byId.get(id); return row === undefined ? [] : [row]; });
        if (rows.length === 0) continue;
        const kinds = new Set(rows.map((row) => row.kind));
        const first = matchers.find((matcher) => matcher.id === group[0]);
        const kind = kinds.size === 1 ? rows[0]?.kind ?? "nice_to_have" : (first === undefined ? "nice_to_have" : refineKind(text, job.title, first, "nice_to_have"));
        const targetId = rows[0]?.requirement_id;
        if (targetId === undefined) continue;
        for (const id of group) {
          if (byId.has(id)) continue;
          if (!dryRun) await client.query("INSERT INTO requirement_option (requirement_id, competency_id) VALUES ($1, $2)", [targetId, id]);
          byId.set(id, { requirement_id: targetId, competency_id: id, kind });
        }
        if (rows.length > 1) {
          const sourceIds = [...new Set(rows.slice(1).map((row) => row.requirement_id))].filter((id) => id !== targetId);
          if (!dryRun) {
            await client.query("UPDATE requirement SET kind = $2 WHERE id = $1", [targetId, kind]);
            if (sourceIds.length > 0) {
              // Primero se pasan al requisito destino todas las opciones de los que se van a borrar (sin duplicar) y recién después se borran.
              await client.query(
                `UPDATE requirement_option SET requirement_id = $1
                  WHERE requirement_id = ANY($2::int[]) AND competency_id NOT IN (SELECT competency_id FROM requirement_option WHERE requirement_id = $1)`,
                [targetId, sourceIds],
              );
              await client.query("DELETE FROM requirement WHERE id = ANY($1::int[])", [sourceIds]);
            }
          }
          for (const [competencyId, row] of byId) {
            if (sourceIds.includes(row.requirement_id)) byId.set(competencyId, { ...row, requirement_id: targetId });
          }
          if (sourceIds.length > 0) stats.alternatives++;
        }
      }

      const refreshed = await client.query<{ competency_id: number; requirement_id: number }>(
        "SELECT o.competency_id, r.id AS requirement_id FROM requirement r JOIN requirement_option o ON o.requirement_id = r.id WHERE r.job_id = $1", [job.id],
      );
      const have = new Set(refreshed.rows.map((row) => row.competency_id));
      for (const matcher of matchers) {
        if (frequent.has(matcher.id) || !matcher.re.test(text) || have.has(matcher.id)) continue;
        const kind = refineKind(text, job.title, matcher, "nice_to_have");
        if (!dryRun) {
          const inserted = await client.query<{ id: number }>("INSERT INTO requirement (job_id, kind) VALUES ($1, $2) RETURNING id", [job.id, kind]);
          const id = inserted.rows[0]?.id;
          if (id !== undefined) await client.query("INSERT INTO requirement_option (requirement_id, competency_id) VALUES ($1, $2)", [id, matcher.id]);
        }
        stats.tools++;
      }
      const single = await client.query<{ id: number; competency_id: number; kind: "required" | "nice_to_have" }>(
        `SELECT r.id, o.competency_id, r.kind FROM requirement r JOIN requirement_option o ON o.requirement_id = r.id
          WHERE r.job_id = $1 AND (SELECT count(*) FROM requirement_option x WHERE x.requirement_id = r.id) = 1`, [job.id],
      );
      for (const row of single.rows) {
        const matcher = matchers.find((item) => item.id === row.competency_id);
        if (matcher === undefined) continue;
        const kind = refineKind(text, job.title, matcher, row.kind);
        if (kind !== row.kind) {
          if (!dryRun) await client.query("UPDATE requirement SET kind = $2 WHERE id = $1", [row.id, kind]);
          stats.kinds++;
        }
      }
      if (dryRun) await client.query("ROLLBACK"); else await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
    if (stats.reviewed % 100 === 0) console.log(`Revisadas ${stats.reviewed} ofertas...`);
  }
  if (!dryRun) {
    await pool.query("REFRESH MATERIALIZED VIEW mv_classified_job");
    await pool.query("REFRESH MATERIALIZED VIEW mv_job_competency");
  }
  console.log(`${dryRun ? "Simulación. " : ""}Ofertas revisadas: ${stats.reviewed}; inglés agregado: ${stats.english}; grupos de alternativas fusionados: ${stats.alternatives}; herramientas agregadas: ${stats.tools}; kinds cambiados: ${stats.kinds}.`);
} finally { await pool.end(); }
