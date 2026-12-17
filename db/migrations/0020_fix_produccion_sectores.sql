-- Completar aislamiento de sectores en producción (idempotente).
-- Si 0018 ya corrió en producción (columnas sector en app_user y job), esto no falla.
-- Aplica: sector en profile/competency, roles y competencias de Administración,
-- y recrea las vistas materializadas con sector (exclusiones "no es de IT" solo en IT).
BEGIN;

-- 1) Columna sector en profile (si no existe)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profile' AND column_name = 'sector'
  ) THEN
    ALTER TABLE profile ADD COLUMN sector TEXT NOT NULL DEFAULT 'it' CHECK (sector IN ('it', 'admin', 'both'));
  END IF;
END $$;

-- 2) Columna sector en competency (si no existe)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'competency' AND column_name = 'sector'
  ) THEN
    ALTER TABLE competency ADD COLUMN sector TEXT NOT NULL DEFAULT 'it' CHECK (sector IN ('it', 'admin', 'both'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS profile_sector_idx ON profile (sector);
CREATE INDEX IF NOT EXISTS competency_sector_idx ON competency (sector);

-- 3) "other" compartido
UPDATE profile SET sector = 'both' WHERE slug = 'other' AND sector <> 'both';

-- 4) Roles de Administración (upsert)
INSERT INTO profile (slug, name, sector) VALUES
  ('administracion', 'Administración', 'admin'),
  ('contabilidad',   'Contabilidad',   'admin'),
  ('finanzas',       'Finanzas',       'admin'),
  ('rrhh',           'Recursos Humanos', 'admin'),
  ('operaciones',    'Operaciones',    'admin'),
  ('ventas',         'Ventas',         'admin')
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector;

-- 4b) Competencias compartidas (both)
UPDATE competency SET sector = 'both' WHERE name IN (
  'SQL', 'Excel', 'Power BI', 'Tableau', 'Inglés', 'Comunicación', 'Trabajo en equipo',
  'Liderazgo', 'Autonomía', 'Resolución de problemas', 'Pensamiento analítico', 'Proactividad',
  'Orientación al cliente', 'Adaptabilidad', 'Aprendizaje continuo', 'Organización',
  'Pensamiento crítico', 'Colaboración con otras áreas', 'Portfolio', 'Título universitario'
) AND sector <> 'both';

-- 5) Competencias de Administración (upsert por nombre, sin duplicar por unique index en lower(name))
-- Helper: insertar competencia y sus alias si no existe; si existe, actualizar sector/is_approved.
CREATE TEMP TABLE admin_comps (name TEXT, type TEXT, aliases TEXT[]) ON COMMIT DROP;
INSERT INTO admin_comps VALUES
  ('SAP',             'technology', ARRAY['sap', 'sap business one', 'sap fi', 'sap mm']),
  ('ERP',             'technology', ARRAY['erp', 'odoo', 'dynamics', 'dynamics 365']),
  ('CRM',             'technology', ARRAY['crm', 'salesforce', 'hubspot']),
  ('Facturación',     'technology', ARRAY['facturacion', 'invoicing', 'emision de facturas']),
  ('Contabilidad',    'technology', ARRAY['contabilidad', 'accounting', 'contable']),
  ('Nóminas y Payroll','technology', ARRAY['nominas', 'payroll', 'liquidacion de sueldos', 'liquidacion de nominas']),
  ('Conciliación bancaria','technology', ARRAY['conciliacion bancaria', 'conciliacion']),
  ('Impuestos',       'technology', ARRAY['impuestos', 'taxation', 'iva', 'liquidacion de impuestos']),
  ('Google Workspace', 'technology', ARRAY['google workspace', 'google drive', 'gmail']),
  ('Negociación',     'soft_skill', ARRAY['negociacion']),
  ('Atención al cliente', 'soft_skill', ARRAY['atencion al cliente']),
  ('Gestión de proveedores','soft_skill', ARRAY['gestion de proveedores', 'compras', 'procurement']),
  ('Planificación',   'soft_skill', ARRAY['planificacion', 'forecasting', 's&op']),
  ('LinkedIn',        'evidence',   ARRAY['linkedin']);

DO $$
DECLARE
  rec RECORD;
  cid INTEGER;
BEGIN
  FOR rec IN SELECT * FROM admin_comps LOOP
    -- Upsert competencia
    INSERT INTO competency (name, type, sector, is_approved)
    VALUES (rec.name, rec.type, 'admin', TRUE)
    ON CONFLICT ((lower(name))) DO UPDATE SET sector = 'admin', is_approved = TRUE
    RETURNING id INTO cid;
    -- Aliases
    INSERT INTO competency_alias (alias, competency_id)
    SELECT a, cid FROM unnest(rec.aliases) AS a
    ON CONFLICT (alias) DO NOTHING;
  END LOOP;
END $$;

-- 6) Recrear vistas materializadas con sector (idempotente: DROP IF EXISTS + CREATE)
DROP MATERIALIZED VIEW IF EXISTS mv_job_competency;
DROP MATERIALIZED VIEW IF EXISTS mv_classified_job;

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
CREATE INDEX IF NOT EXISTS mv_classified_job_sector_idx ON mv_classified_job (sector, published_at);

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
CREATE INDEX IF NOT EXISTS mv_job_competency_filters_idx ON mv_job_competency (profile, job_type, published_at);
CREATE INDEX IF NOT EXISTS mv_job_competency_sector_filters_idx ON mv_job_competency (sector, profile, job_type, published_at);

-- Refrescar para poblar con datos existentes
REFRESH MATERIALIZED VIEW mv_classified_job;
REFRESH MATERIALIZED VIEW mv_job_competency;

COMMIT;
