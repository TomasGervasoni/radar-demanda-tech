-- Sectores aislados: IT y Administración.
-- Las actualizaciones ordinarias no modifican sector; el cambio explícito queda auditado.
BEGIN;

ALTER TABLE app_user
  ADD COLUMN sector TEXT NOT NULL DEFAULT 'it' CHECK (sector IN ('it', 'admin'));

ALTER TABLE job
  ADD COLUMN sector TEXT NOT NULL DEFAULT 'it' CHECK (sector IN ('it', 'admin'));

CREATE INDEX job_sector_idx ON job (sector);

CREATE TABLE sector_change_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  from_sector TEXT NOT NULL CHECK (from_sector IN ('it', 'admin')),
  to_sector TEXT NOT NULL CHECK (to_sector IN ('it', 'admin')),
  admin_id INTEGER NOT NULL REFERENCES app_user (id),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX sector_change_log_user_idx ON sector_change_log (user_id, created_at DESC);
CREATE INDEX sector_change_log_admin_idx ON sector_change_log (admin_id, created_at DESC);

CREATE OR REPLACE FUNCTION change_user_sector(
  p_target_user_id INTEGER,
  p_new_sector TEXT,
  p_admin_id INTEGER,
  p_reason TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_current_sector TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM app_user WHERE id = p_admin_id AND role = 'admin') THEN
    RAISE EXCEPTION 'Solo administradores pueden cambiar el sector';
  END IF;
  IF p_new_sector NOT IN ('it', 'admin') THEN
    RAISE EXCEPTION 'Sector inválido: debe ser it o admin';
  END IF;

  SELECT sector INTO v_current_sector FROM app_user WHERE id = p_target_user_id FOR UPDATE;
  IF v_current_sector IS NULL THEN
    RAISE EXCEPTION 'Usuario no encontrado';
  END IF;
  IF v_current_sector = p_new_sector THEN
    RETURN;
  END IF;

  UPDATE app_user SET sector = p_new_sector WHERE id = p_target_user_id;
  INSERT INTO sector_change_log (user_id, from_sector, to_sector, admin_id, reason)
  VALUES (p_target_user_id, v_current_sector, p_new_sector, p_admin_id, p_reason);
END;
$$;

REVOKE UPDATE (sector) ON app_user FROM PUBLIC;
REVOKE UPDATE (sector) ON job FROM PUBLIC;

COMMIT;
