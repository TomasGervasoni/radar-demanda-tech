-- Etapa 4: módulo de Analítica. Una vista materializada "aplana" ofertas y competencias:
-- una fila por (oferta, competencia aprobada). Se recalcula después de importar o clasificar
-- (REFRESH), así el panel responde rápido (RNF-07). Power BI se conecta a esta misma vista.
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
JOIN source s             ON s.id = j.source_id
JOIN profile p            ON p.id = j.profile_id
JOIN requirement r        ON r.job_id = j.id
JOIN requirement_option o ON o.requirement_id = r.id
JOIN competency c         ON c.id = o.competency_id AND c.is_approved
WHERE j.classification_status = 'classified'
GROUP BY j.id, c.id, p.slug, s.slug;

-- Índice único: permite REFRESH ... CONCURRENTLY (sin bloquear lecturas).
CREATE UNIQUE INDEX mv_job_competency_uq ON mv_job_competency (job_id, competency_id);
CREATE INDEX mv_job_competency_filters_idx ON mv_job_competency (profile, job_type, published_at);

-- Ofertas clasificadas (denominador de los porcentajes), con los mismos filtros.
CREATE MATERIALIZED VIEW mv_classified_job AS
SELECT j.id AS job_id, p.slug AS profile, j.job_type, j.work_mode, j.seniority, j.countries,
       j.published_at, j.salary_usd_monthly, s.slug AS source
FROM job j
JOIN source s  ON s.id = j.source_id
JOIN profile p ON p.id = j.profile_id
WHERE j.classification_status = 'classified';

CREATE UNIQUE INDEX mv_classified_job_uq ON mv_classified_job (job_id);
