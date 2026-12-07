import type pg from "pg";
import type {
  AuditEntry, CompetencyType, ImportRun, PendingCompetency, RequirementGroup, RequirementsInput, ReviewJob,
} from "@radar/shared";

/**
 * Módulo de Administración. Es el único que cruza módulos a propósito: corrige datos de
 * Catálogo y Clasificación, siempre en una transacción y dejando registro en admin_audit.
 */
type Client = pg.Pool | pg.PoolClient;
type AuditAction = AuditEntry["action"];

async function transaction<T>(db: pg.Pool, work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function audit(client: Client, adminId: number, action: AuditAction, target: string, details: object): Promise<void> {
  await client.query("INSERT INTO admin_audit (admin_id, action, target, details) VALUES ($1, $2, $3, $4)", [
    adminId, action, target, JSON.stringify(details),
  ]);
}

const iso = (d: Date | null) => (d === null ? null : d.toISOString());

export async function listImportRuns(db: pg.Pool, limit: number): Promise<ImportRun[]> {
  const result = await db.query<{
    id: number; slug: ImportRun["source"]; started_at: Date; finished_at: Date | null; status: ImportRun["status"];
    new_count: number; updated_count: number; error_count: number; error_message: string | null;
  }>(
    `SELECT r.id, s.slug, r.started_at, r.finished_at, r.status, r.new_count, r.updated_count, r.error_count, r.error_message
       FROM import_run r JOIN source s ON s.id = r.source_id ORDER BY r.started_at DESC LIMIT $1`,
    [limit],
  );
  return result.rows.map((r) => ({
    id: r.id, source: r.slug, startedAt: r.started_at.toISOString(), finishedAt: iso(r.finished_at), status: r.status,
    newCount: r.new_count, updatedCount: r.updated_count, errorCount: r.error_count, errorMessage: r.error_message,
  }));
}

/** RN-04: lo que la IA nombró y no estaba en el catálogo, ordenado por cuántas ofertas lo piden. */
export async function listPendingCompetencies(db: pg.Pool, limit: number): Promise<PendingCompetency[]> {
  const result = await db.query<{ id: number; name: string; type: CompetencyType; uses: string; aliases: string[] }>(
    `SELECT c.id, c.name, c.type,
            (SELECT count(*) FROM requirement_option o WHERE o.competency_id = c.id) AS uses,
            coalesce((SELECT array_agg(a.alias ORDER BY a.alias) FROM competency_alias a WHERE a.competency_id = c.id), '{}') AS aliases
       FROM competency c WHERE NOT c.is_approved ORDER BY uses DESC, c.name LIMIT $1`,
    [limit],
  );
  return result.rows.map((r) => ({ id: r.id, name: r.name, type: r.type, uses: Number(r.uses), aliases: r.aliases }));
}

export async function approveCompetency(
  db: pg.Pool, adminId: number, id: number, input: { name: string; type: CompetencyType },
): Promise<boolean> {
  return transaction(db, async (client) => {
    const result = await client.query(
      "UPDATE competency SET name = $2, type = $3, is_approved = TRUE WHERE id = $1 AND NOT is_approved",
      [id, input.name, input.type],
    );
    if (result.rowCount === 0) return false;
    await client.query(
      "INSERT INTO competency_alias (alias, competency_id) VALUES (lower($1), $2) ON CONFLICT DO NOTHING",
      [input.name, id],
    );
    await audit(client, adminId, "approve_competency", `competency:${id}`, input);
    return true;
  });
}

/**
 * Fusiona un duplicado ("ReactJS") en la competencia correcta ("React"): mueve sus usos en
 * requisitos y perfiles de usuario, conserva su nombre como alias y lo borra.
 */
export async function mergeCompetency(db: pg.Pool, adminId: number, fromId: number, intoId: number): Promise<boolean> {
  if (fromId === intoId) return false;
  return transaction(db, async (client) => {
    const found = await client.query<{ id: number; name: string }>(
      "SELECT id, name FROM competency WHERE id = ANY($1::int[]) FOR UPDATE", [[fromId, intoId]],
    );
    const from = found.rows.find((r) => r.id === fromId);
    if (from === undefined || found.rows.length < 2) return false;
    await client.query(
      `INSERT INTO requirement_option (requirement_id, competency_id)
       SELECT requirement_id, $2 FROM requirement_option WHERE competency_id = $1 ON CONFLICT DO NOTHING`,
      [fromId, intoId],
    );
    await client.query("DELETE FROM requirement_option WHERE competency_id = $1", [fromId]);
    await client.query(
      `INSERT INTO user_competency (user_id, competency_id, evidence_url)
       SELECT user_id, $2, evidence_url FROM user_competency WHERE competency_id = $1 ON CONFLICT DO NOTHING`,
      [fromId, intoId],
    );
    await client.query("DELETE FROM user_competency WHERE competency_id = $1", [fromId]);
    await client.query("UPDATE competency_alias SET competency_id = $2 WHERE competency_id = $1", [fromId, intoId]);
    await client.query(
      "INSERT INTO competency_alias (alias, competency_id) VALUES (lower($1), $2) ON CONFLICT DO NOTHING", [from.name, intoId],
    );
    await client.query("DELETE FROM competency WHERE id = $1", [fromId]);
    await audit(client, adminId, "merge_competency", `competency:${fromId}`, { from: from.name, intoId });
    return true;
  });
}

/**
 * Descarta un nombre que no es una competencia real (la IA a veces inventa frases). Se quita
 * de los requisitos; los requisitos que quedan sin opciones se borran.
 */
export async function rejectCompetency(db: pg.Pool, adminId: number, id: number): Promise<boolean> {
  return transaction(db, async (client) => {
    const found = await client.query<{ name: string }>("SELECT name FROM competency WHERE id = $1 AND NOT is_approved", [id]);
    const name = found.rows[0]?.name;
    if (name === undefined) return false;
    const touched = await client.query<{ requirement_id: number }>(
      "DELETE FROM requirement_option WHERE competency_id = $1 RETURNING requirement_id", [id],
    );
    await client.query(
      `DELETE FROM requirement r WHERE r.id = ANY($1::int[])
         AND NOT EXISTS (SELECT 1 FROM requirement_option o WHERE o.requirement_id = r.id)`,
      [touched.rows.map((r) => r.requirement_id)],
    );
    await client.query("DELETE FROM user_competency WHERE competency_id = $1", [id]);
    await client.query("DELETE FROM competency WHERE id = $1", [id]);
    await audit(client, adminId, "reject_competency", `competency:${id}`, { name });
    return true;
  });
}

export async function listReviewJobs(db: pg.Pool, status: ReviewJob["status"], limit: number): Promise<ReviewJob[]> {
  const result = await db.query<{
    id: number; title: string; slug: ReviewJob["source"]; original_url: string; classification_status: ReviewJob["status"];
    classified_at: Date | null; reviewed_at: Date | null;
  }>(
    `SELECT j.id, j.title, s.slug, j.original_url, j.classification_status, j.classified_at, j.reviewed_at
       FROM job j JOIN source s ON s.id = j.source_id
      WHERE j.is_active AND j.classification_status = $1
      ORDER BY j.classified_at DESC NULLS LAST, j.id DESC LIMIT $2`,
    [status, limit],
  );
  return result.rows.map((r) => ({
    id: r.id, title: r.title, source: r.slug, originalUrl: r.original_url, status: r.classification_status,
    classifiedAt: iso(r.classified_at), reviewedAt: iso(r.reviewed_at),
  }));
}

export async function jobRequirements(db: pg.Pool, jobId: number): Promise<RequirementGroup[]> {
  const result = await db.query<{ id: number; kind: RequirementGroup["kind"]; options: RequirementGroup["options"] }>(
    `SELECT r.id, r.kind,
            json_agg(json_build_object('id', c.id, 'name', c.name, 'type', c.type, 'isApproved', c.is_approved) ORDER BY c.name) AS options
       FROM requirement r JOIN requirement_option o ON o.requirement_id = r.id JOIN competency c ON c.id = o.competency_id
      WHERE r.job_id = $1 GROUP BY r.id ORDER BY r.kind DESC, r.id`,
    [jobId],
  );
  return result.rows;
}

/** HU-03: el admin reemplaza los requisitos de una oferta; queda clasificada y auditada. */
export async function replaceRequirements(db: pg.Pool, adminId: number, jobId: number, groups: RequirementsInput): Promise<boolean> {
  return transaction(db, async (client) => {
    const job = await client.query("UPDATE job SET classification_status = 'classified', reviewed_by = $2, reviewed_at = now(), classified_at = coalesce(classified_at, now()) WHERE id = $1", [jobId, adminId]);
    if (job.rowCount === 0) return false;
    await client.query("DELETE FROM requirement WHERE job_id = $1", [jobId]);
    for (const group of groups) {
      const inserted = await client.query<{ id: number }>(
        "INSERT INTO requirement (job_id, kind) VALUES ($1, $2) RETURNING id", [jobId, group.kind],
      );
      const requirementId = inserted.rows[0]?.id;
      if (requirementId === undefined) throw new Error("No se pudo crear el requisito");
      await client.query(
        `INSERT INTO requirement_option (requirement_id, competency_id)
         SELECT $1, c.id FROM competency c WHERE c.id = ANY($2::int[]) ON CONFLICT DO NOTHING`,
        [requirementId, group.competencyIds],
      );
    }
    await audit(client, adminId, "edit_requirements", `job:${jobId}`, { groups });
    return true;
  });
}

export async function listAudit(db: pg.Pool, limit: number): Promise<AuditEntry[]> {
  const result = await db.query<{ id: number; email: string; action: AuditAction; target: string; created_at: Date }>(
    `SELECT a.id, u.email, a.action, a.target, a.created_at FROM admin_audit a JOIN app_user u ON u.id = a.admin_id
      ORDER BY a.created_at DESC LIMIT $1`,
    [limit],
  );
  return result.rows.map((r) => ({ id: r.id, adminEmail: r.email, action: r.action, target: r.target, createdAt: r.created_at.toISOString() }));
}
