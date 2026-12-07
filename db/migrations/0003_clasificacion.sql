-- Etapa 3: módulo de Catálogo (perfiles, competencias, alias) y requisitos de cada oferta.
-- perfil -> profile, competencia -> competency, alias_competencia -> competency_alias,
-- requisito -> requirement, requisito_opcion -> requirement_option.

CREATE TABLE profile (
  id   SMALLSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

INSERT INTO profile (slug, name) VALUES
  ('backend', 'Backend'), ('frontend', 'Frontend'), ('fullstack', 'Full Stack'),
  ('mobile', 'Mobile'), ('data', 'Datos'), ('devops', 'DevOps / Infraestructura'),
  ('qa', 'QA / Testing'), ('ml_ai', 'Machine Learning / IA'), ('security', 'Seguridad'),
  ('other', 'Otro');

-- RN-23: cuatro tipos de competencia. Lo desconocido entra sin aprobar (RN-03).
CREATE TABLE competency (
  id               SERIAL  PRIMARY KEY,
  name             TEXT    NOT NULL,
  type             TEXT    NOT NULL CHECK (type IN ('technology', 'soft_skill', 'certification', 'evidence')),
  subtype          TEXT,
  -- RN-28: solo para certificaciones.
  provider         TEXT,
  cost             TEXT    CHECK (cost IN ('free', 'paid', 'unknown')),
  cost_usd         NUMERIC(10, 2) CHECK (cost_usd >= 0),
  cost_verified_at DATE,
  official_url     TEXT,
  is_approved      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX competency_name_uq ON competency (lower(name));

-- Resuelve "ReactJS" -> React. El alias se guarda en minúsculas.
CREATE TABLE competency_alias (
  alias         TEXT    PRIMARY KEY CHECK (alias = lower(alias)),
  competency_id INTEGER NOT NULL REFERENCES competency (id) ON DELETE CASCADE
);

-- RN-02: un requisito es un grupo de una o más competencias alternativas.
CREATE TABLE requirement (
  id     SERIAL  PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job (id) ON DELETE CASCADE,
  kind   TEXT    NOT NULL CHECK (kind IN ('required', 'nice_to_have'))
);
CREATE INDEX requirement_job_idx ON requirement (job_id);

CREATE TABLE requirement_option (
  requirement_id INTEGER NOT NULL REFERENCES requirement (id) ON DELETE CASCADE,
  competency_id  INTEGER NOT NULL REFERENCES competency (id),
  PRIMARY KEY (requirement_id, competency_id)
);
CREATE INDEX requirement_option_competency_idx ON requirement_option (competency_id);

ALTER TABLE job
  ADD COLUMN profile_id    SMALLINT REFERENCES profile (id),
  ADD COLUMN ai_provider   TEXT CHECK (ai_provider IN ('ollama', 'gemini')),
  ADD COLUMN classified_at TIMESTAMPTZ;
