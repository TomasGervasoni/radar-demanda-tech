-- Aislamiento por sector (IT / Administración) del catálogo y de las vistas de analítica.
-- El sector de una cuenta y el de una oferta ya existen (0018). Ahora:
--   1) el catálogo (perfiles y competencias) dice a qué sector pertenece cada cosa;
--   2) las vistas materializadas llevan el sector de la oferta y solo aplican las
--      exclusiones "esto no es de IT" a las ofertas de IT (Administration necesita esas ofertas);
--   3) se siembran los roles y las competencias del sector Administración.
BEGIN;

-- A qué sector pertenece cada perfil y cada competencia ('both' = compartido por los dos).
ALTER TABLE profile
  ADD COLUMN sector TEXT NOT NULL DEFAULT 'it' CHECK (sector IN ('it', 'admin', 'both'));

ALTER TABLE competency
  ADD COLUMN sector TEXT NOT NULL DEFAULT 'it' CHECK (sector IN ('it', 'admin', 'both'));

CREATE INDEX profile_sector_idx ON profile (sector);
CREATE INDEX competency_sector_idx ON competency (sector);

-- "other" sirve para los dos sectores.
UPDATE profile SET sector = 'both' WHERE slug = 'other';

-- Roles del sector Administración (los de IT no cambian).
INSERT INTO profile (slug, name, sector) VALUES
  ('administracion', 'Administración', 'admin'),
  ('contabilidad',   'Contabilidad',   'admin'),
  ('finanzas',       'Finanzas',       'admin'),
  ('rrhh',           'Recursos Humanos', 'admin'),
  ('operaciones',    'Operaciones',    'admin'),
  ('ventas',         'Ventas',         'admin')
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector;

-- Competencias que sirven en los dos sectores: las herramientas de ofimática/análisis y las
-- habilidades blandas que pide cualquier equipo.
UPDATE competency SET sector = 'both' WHERE name IN (
  'SQL', 'Excel', 'Power BI', 'Tableau', 'Inglés', 'Comunicación', 'Trabajo en equipo',
  'Liderazgo', 'Autonomía', 'Resolución de problemas', 'Pensamiento analítico', 'Proactividad',
  'Orientación al cliente', 'Adaptabilidad', 'Aprendizaje continuo', 'Organización',
  'Pensamiento crítico', 'Colaboración con otras áreas', 'Portfolio', 'Título universitario'
);

-- Competencias del sector Administración: herramientas de la gestión y habilidades propias.
-- Se reaprovechan si ya existían (algunas se crean a mano desde el panel /admin).
WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('SAP', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['sap', 'sap business one', 'sap fi', 'sap mm']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('ERP', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['erp', 'odoo', 'dynamics', 'dynamics 365']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('CRM', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['crm', 'salesforce', 'hubspot']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Facturación', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['facturacion', 'invoicing', 'emision de facturas']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Contabilidad', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['contabilidad', 'accounting', 'contable']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Nóminas y Payroll', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['nominas', 'payroll', 'liquidacion de sueldos', 'liquidacion de nominas']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Conciliación bancaria', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['conciliacion bancaria', 'conciliacion']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Impuestos', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['impuestos', 'taxation', 'iva', 'liquidacion de impuestos']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Google Workspace', 'technology', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['google workspace', 'google drive', 'gmail']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Negociación', 'soft_skill', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['negociacion']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Atención al cliente', 'soft_skill', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['atencion al cliente']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Gestión de proveedores', 'soft_skill', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['gestion de proveedores', 'compras', 'procurement']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('Planificación', 'soft_skill', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['planificacion', 'forecasting', 's&op']) AS a
ON CONFLICT (alias) DO NOTHING;

WITH c AS (
  INSERT INTO competency (name, type, sector, is_approved) VALUES ('LinkedIn', 'evidence', 'admin', TRUE)
  ON CONFLICT ((lower(name))) DO UPDATE SET sector = EXCLUDED.sector, is_approved = TRUE
  RETURNING id
)
INSERT INTO competency_alias (alias, competency_id) SELECT a, c.id FROM c, unnest(ARRAY['linkedin']) AS a
ON CONFLICT (alias) DO NOTHING;

-- Vistas materializadas: ahora llevan el sector de la oferta. Las exclusiones "no es de IT"
-- (ventas, marketing, RR. HH., administración...) SOLO se aplican al sector IT: en Administración
-- esas ofertas son justamente el objeto del análisis.
DROP MATERIALIZED VIEW mv_job_competency;
DROP MATERIALIZED VIEW mv_classified_job;

CREATE MATERIALIZED VIEW mv_classified_job AS
SELECT j.id AS job_id, j.sector AS sector, p.slug AS profile, j.job_type, j.work_mode, j.seniority, j.countries,
       j.published_at, j.salary_usd_monthly, s.slug AS source
FROM job j
JOIN source s  ON s.id = j.source_id
JOIN profile p ON p.id = j.profile_id
WHERE j.classification_status = 'classified' AND j.is_active
  AND (j.sector <> 'it' OR NOT (
    j.title ~* '\y(sales|account executive|marketing|recruiter|talent|customer success|accountant|content writer|copywriter|product manager|people ops|legal|counsel|finance|payroll|business development|office manager)\y'
    AND j.title !~* '\y(engineer|developer|desarrollador|devops|data|software|programador|analista|qa|sre|security|architect|machine|ml|ai|python|java|react|node|cloud|dba|sysadmin|full.?stack|backend|frontend|ios|android|technical|tech)\y'
  ))
  AND (j.sector <> 'it' OR NOT (
    NOT EXISTS (
      SELECT 1 FROM requirement r
      JOIN requirement_option o ON o.requirement_id = r.id
      JOIN competency c ON c.id = o.competency_id AND c.is_approved AND c.type = 'technology'
      WHERE r.job_id = j.id)
    AND (j.title || ' ' || j.description) ~* '(contabilidad|accounting|accountant|finanzas|nursing|enfermer|abogac|law degree|graphic design|diseñ[oa] gráfic|transcription|community manager|growth hack|actuar|copywrit|recursos humanos|human resources|solar|battery storage|renewable energy|power plant|civil engineer|mechanical engineer|electrical engineer|chemical engineer|construction manager|manufacturing|pharma|clinical)'
  ));

CREATE UNIQUE INDEX mv_classified_job_uq ON mv_classified_job (job_id);
CREATE INDEX mv_classified_job_sector_idx ON mv_classified_job (sector, published_at);

CREATE MATERIALIZED VIEW mv_job_competency AS
SELECT
  j.id                  AS job_id,
  j.sector              AS sector,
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
WHERE j.classification_status = 'classified' AND j.is_active
GROUP BY j.id, j.sector, c.id, p.slug, s.slug;

CREATE UNIQUE INDEX mv_job_competency_uq ON mv_job_competency (job_id, competency_id);
CREATE INDEX mv_job_competency_filters_idx ON mv_job_competency (profile, job_type, published_at);
CREATE INDEX mv_job_competency_sector_filters_idx ON mv_job_competency (sector, profile, job_type, published_at);

COMMIT;
