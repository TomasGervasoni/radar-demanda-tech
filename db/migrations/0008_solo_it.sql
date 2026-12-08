-- Las ofertas que no son de IT no deben sumar a ningún porcentaje. Se excluyen de las dos vistas:
--  a) el título es de un rol de negocio (ventas, marketing, RR. HH., producto...) y no nombra nada técnico;
--  b) no pide ninguna tecnología aprobada Y el título o la descripción apuntan a otra disciplina
--     (contabilidad, derecho, enfermería, diseño gráfico, transcripción, community manager...).
-- Si no pide tecnologías aprobadas pero parece IT (p. ej. "SIEM Engineer") se conserva: el problema
-- ahí es el catálogo, no la oferta (el admin puede aprobar esas tecnologías).
DROP MATERIALIZED VIEW mv_job_competency;
DROP MATERIALIZED VIEW mv_classified_job;

CREATE MATERIALIZED VIEW mv_classified_job AS
SELECT j.id AS job_id, p.slug AS profile, j.job_type, j.work_mode, j.seniority, j.countries,
       j.published_at, j.salary_usd_monthly, s.slug AS source
FROM job j
JOIN source s  ON s.id = j.source_id
JOIN profile p ON p.id = j.profile_id
WHERE j.classification_status = 'classified'
  AND NOT (
    j.title ~* '\y(sales|account executive|marketing|recruiter|talent|customer success|accountant|content writer|copywriter|product manager|people ops|legal|counsel|finance|payroll|business development|office manager)\y'
    AND j.title !~* '\y(engineer|developer|desarrollador|devops|data|software|programador|analista|qa|sre|security|architect|machine|ml|ai|python|java|react|node|cloud|dba|sysadmin|full.?stack|backend|frontend|ios|android|technical|tech)\y'
  )
  AND NOT (
    NOT EXISTS (
      SELECT 1 FROM requirement r
      JOIN requirement_option o ON o.requirement_id = r.id
      JOIN competency c ON c.id = o.competency_id AND c.is_approved AND c.type = 'technology'
      WHERE r.job_id = j.id)
    AND (j.title || ' ' || j.description) ~* '(contabilidad|accounting|accountant|finanzas|nursing|enfermer|abogac|law degree|graphic design|diseñ[oa] gráfic|transcription|community manager|growth hack|actuar|copywrit|recursos humanos|human resources)'
  );

CREATE UNIQUE INDEX mv_classified_job_uq ON mv_classified_job (job_id);

CREATE MATERIALIZED VIEW mv_job_competency AS
SELECT
  j.id                  AS job_id,
  c.id                  AS competency_id,
  c.name                AS competency_name,
  c.type                AS competency_type,
  bool_or(r.kind = 'required') AS is_required,
  p.slug                AS profile,
  j.job_type,
  j.work_mode,
  j.seniority,
  j.countries,
  j.published_at,
  j.salary_usd_monthly,
  s.slug                AS source
FROM job j
JOIN mv_classified_job m  ON m.job_id = j.id
JOIN source s             ON s.id = j.source_id
JOIN profile p            ON p.id = j.profile_id
JOIN requirement r        ON r.job_id = j.id
JOIN requirement_option o ON o.requirement_id = r.id
JOIN competency c         ON c.id = o.competency_id AND c.is_approved
WHERE j.classification_status = 'classified'
GROUP BY j.id, c.id, p.slug, s.slug;

CREATE UNIQUE INDEX mv_job_competency_uq ON mv_job_competency (job_id, competency_id);
CREATE INDEX mv_job_competency_filters_idx ON mv_job_competency (profile, job_type, published_at);
