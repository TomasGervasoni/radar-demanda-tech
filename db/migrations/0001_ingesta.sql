-- Etapa 1: tablas del módulo de Ingesta (ver modelo de datos de los requerimientos).
-- Los nombres van en inglés como el resto de los identificadores:
-- fuente -> source, ejecucion_importacion -> import_run, oferta -> job.

-- Fuentes de ofertas y sus límites de uso.
CREATE TABLE source (
  id                   SMALLSERIAL PRIMARY KEY,
  slug                 TEXT        NOT NULL UNIQUE,
  name                 TEXT        NOT NULL,
  api_url              TEXT        NOT NULL,
  is_active            BOOLEAN     NOT NULL DEFAULT TRUE,
  -- NULL = sin límite publicado. Remotive: 4 por día.
  max_requests_per_day INTEGER     CHECK (max_requests_per_day > 0)
);

INSERT INTO source (slug, name, api_url, max_requests_per_day) VALUES
  ('getonboard', 'Get on Board', 'https://www.getonbrd.com/api/v0', NULL),
  ('himalayas',  'Himalayas',    'https://himalayas.app/jobs/api', NULL),
  ('remotive',   'Remotive',     'https://remotive.com/api/remote-jobs', 4),
  ('hn',         'HN "Who is hiring"', 'https://hacker-news.firebaseio.com/v0', NULL);

-- Cada ejecución del importador por fuente (RF-02).
CREATE TABLE import_run (
  id            SERIAL      PRIMARY KEY,
  source_id     SMALLINT    NOT NULL REFERENCES source (id),
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at   TIMESTAMPTZ,
  status        TEXT        NOT NULL DEFAULT 'running'
                CHECK (status IN ('running', 'succeeded', 'failed')),
  new_count     INTEGER     NOT NULL DEFAULT 0,
  updated_count INTEGER     NOT NULL DEFAULT 0,
  error_count   INTEGER     NOT NULL DEFAULT 0,
  error_message TEXT
);

CREATE INDEX import_run_source_started_idx ON import_run (source_id, started_at DESC);

-- Ofertas normalizadas. La clasificación con IA (perfil, requisitos) llega en la etapa 3.
CREATE TABLE job (
  id                  SERIAL      PRIMARY KEY,
  source_id           SMALLINT    NOT NULL REFERENCES source (id),
  external_id         TEXT        NOT NULL,
  title               TEXT        NOT NULL,
  description         TEXT        NOT NULL,
  original_url        TEXT        NOT NULL,
  company             TEXT,
  countries           TEXT[]      NOT NULL DEFAULT '{}',
  work_mode           TEXT        CHECK (work_mode IN ('remote', 'hybrid', 'on_site')),
  job_type            TEXT        NOT NULL CHECK (job_type IN ('employment', 'freelance')),
  seniority           TEXT        CHECK (seniority IN
                        ('no_experience', 'junior', 'semi_senior', 'senior', 'expert')),
  salary_min          NUMERIC(12, 2) CHECK (salary_min >= 0),
  salary_max          NUMERIC(12, 2) CHECK (salary_max >= 0),
  currency            CHAR(3),
  salary_period       TEXT        CHECK (salary_period IN ('hour', 'month', 'year')),
  published_at        TIMESTAMPTZ NOT NULL,
  -- RN-16: una oferta que deja de aparecer en su fuente se marca cerrada.
  is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
  last_seen_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  classification_status TEXT      NOT NULL DEFAULT 'pending'
                        CHECK (classification_status IN ('pending', 'classified', 'needs_review')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- RN-15: una oferta se identifica por fuente + id externo.
  CONSTRAINT job_source_external_uq UNIQUE (source_id, external_id),
  CONSTRAINT job_salary_range_ck CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
);

CREATE INDEX job_published_idx ON job (published_at DESC);
CREATE INDEX job_classification_pending_idx ON job (id) WHERE classification_status = 'pending';
