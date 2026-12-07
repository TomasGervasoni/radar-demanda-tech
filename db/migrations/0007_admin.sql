-- Etapa 7: administración. Corrección manual de clasificaciones y auditoría (RF-06, HU-03).

-- Quién corrigió a mano la clasificación de una oferta y cuándo.
ALTER TABLE job
  ADD COLUMN reviewed_by INTEGER REFERENCES app_user (id),
  ADD COLUMN reviewed_at TIMESTAMPTZ;

-- Registro de cada acción del admin: qué hizo, sobre qué y con qué datos.
CREATE TABLE admin_audit (
  id         SERIAL      PRIMARY KEY,
  admin_id   INTEGER     NOT NULL REFERENCES app_user (id),
  action     TEXT        NOT NULL CHECK (action IN ('approve_competency', 'merge_competency', 'reject_competency', 'edit_requirements')),
  target     TEXT        NOT NULL,
  details    JSONB       NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX admin_audit_created_idx ON admin_audit (created_at DESC);
