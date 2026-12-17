import type pg from "pg";
import type { Me, Preferences } from "@radar/shared";
import { REFRESH_TTL_DAYS, hashToken } from "./tokens.ts";

/** Módulo de Identidad: dueño de app_user, session y login_attempt. */

interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  role: Me["role"];
  sector: Me["sector"];
  seniority: Me["seniority"];
  work_modes: Me["workModes"];
  countries: string[];
}

const toMe = (r: UserRow): Me => ({
  id: r.id,
  email: r.email,
  role: r.role,
  sector: r.sector,
  seniority: r.seniority,
  workModes: r.work_modes,
  countries: r.countries,
});

export async function createUser(db: pg.Pool, email: string, passwordHash: string, sector: Me["sector"]): Promise<Me | null> {
  const result = await db.query<UserRow>(
    `INSERT INTO app_user (email, password_hash, sector) VALUES ($1, $2, $3)
     ON CONFLICT ((lower(email))) DO NOTHING RETURNING *`,
    [email, passwordHash, sector],
  );
  const row = result.rows[0];
  return row === undefined ? null : toMe(row);
}

export async function findUserByEmail(db: pg.Pool, email: string): Promise<(Me & { passwordHash: string }) | null> {
  const result = await db.query<UserRow>("SELECT * FROM app_user WHERE lower(email) = lower($1)", [email]);
  const row = result.rows[0];
  return row === undefined ? null : { ...toMe(row), passwordHash: row.password_hash };
}

export async function findUserById(db: pg.Pool, id: number): Promise<Me | null> {
  const result = await db.query<UserRow>("SELECT * FROM app_user WHERE id = $1", [id]);
  const row = result.rows[0];
  return row === undefined ? null : toMe(row);
}

export async function updatePreferences(db: pg.Pool, userId: number, prefs: Preferences): Promise<Me | null> {
  const result = await db.query<UserRow>(
    "UPDATE app_user SET seniority = $2, work_modes = $3, countries = $4 WHERE id = $1 RETURNING *",
    [userId, prefs.seniority, prefs.workModes, prefs.countries],
  );
  const row = result.rows[0];
  return row === undefined ? null : toMe(row);
}

export async function recentFailures(db: pg.Pool, email: string): Promise<number> {
  const result = await db.query<{ n: string }>(
    "SELECT count(*) AS n FROM login_attempt WHERE lower(email) = lower($1) AND attempted_at > now() - interval '15 minutes'",
    [email],
  );
  return Number(result.rows[0]?.n ?? 0);
}

export async function recordFailure(db: pg.Pool, email: string): Promise<void> {
  await db.query("INSERT INTO login_attempt (email) VALUES ($1)", [email]);
}

export async function clearFailures(db: pg.Pool, email: string): Promise<void> {
  await db.query("DELETE FROM login_attempt WHERE lower(email) = lower($1)", [email]);
}

export async function createSession(db: pg.Pool, userId: number, refreshToken: string): Promise<void> {
  await db.query(
    `INSERT INTO session (user_id, refresh_token_hash, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [userId, hashToken(refreshToken), REFRESH_TTL_DAYS],
  );
}

/** Rotación: el token de renovación se usa una sola vez; se revoca y se emite otro. */
export async function consumeSession(db: pg.Pool, refreshToken: string): Promise<number | null> {
  const result = await db.query<{ user_id: number }>(
    `UPDATE session SET revoked = TRUE
      WHERE refresh_token_hash = $1 AND NOT revoked AND expires_at > now()
      RETURNING user_id`,
    [hashToken(refreshToken)],
  );
  return result.rows[0]?.user_id ?? null;
}

export async function revokeSession(db: pg.Pool, refreshToken: string): Promise<void> {
  await db.query("UPDATE session SET revoked = TRUE WHERE refresh_token_hash = $1", [hashToken(refreshToken)]);
}
