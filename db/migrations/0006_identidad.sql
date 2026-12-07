-- Etapa 6: módulos de Identidad, Recomendación y Seguimiento.
-- usuario -> app_user ("user" es palabra reservada en PostgreSQL), sesion -> session,
-- usuario_competencia -> user_competency, seguimiento -> job_tracking.

CREATE TABLE app_user (
  id            SERIAL      PRIMARY KEY,
  email         TEXT        NOT NULL,
  password_hash TEXT        NOT NULL,                  -- bcrypt; nunca sale en una respuesta
  role          TEXT        NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  seniority     TEXT        CHECK (seniority IN ('no_experience', 'junior', 'semi_senior', 'senior', 'expert')),
  work_modes    TEXT[]      NOT NULL DEFAULT '{}',
  countries     TEXT[]      NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX app_user_email_uq ON app_user (lower(email));

-- Tokens de renovación: se guarda solo su hash, y se pueden revocar (RNF-01).
CREATE TABLE session (
  id                 SERIAL      PRIMARY KEY,
  user_id            INTEGER     NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  refresh_token_hash TEXT        NOT NULL UNIQUE,
  expires_at         TIMESTAMPTZ NOT NULL,
  revoked            BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HU-06: 5 intentos fallidos en 15 minutos bloquean el login temporalmente.
CREATE TABLE login_attempt (
  email      TEXT        NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX login_attempt_email_idx ON login_attempt (lower(email), attempted_at DESC);

-- RN-25: lo que el usuario declara tener; certificaciones y proyectos llevan enlace.
CREATE TABLE user_competency (
  user_id       INTEGER NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  competency_id INTEGER NOT NULL REFERENCES competency (id),
  evidence_url  TEXT,
  PRIMARY KEY (user_id, competency_id)
);

-- RN-17: estados personales de una oferta; gana el cambio más reciente.
CREATE TABLE job_tracking (
  user_id    INTEGER     NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  job_id     INTEGER     NOT NULL REFERENCES job (id) ON DELETE CASCADE,
  status     TEXT        NOT NULL CHECK (status IN ('favorite', 'applied', 'interview', 'discarded')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, job_id)
);
