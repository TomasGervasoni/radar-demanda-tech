import { ADMIN_PROFILES, ADMIN_ROLE_NAMES, PROFILES, StatsFilterSchema } from "@radar/shared";
import type { Profile, SectorProfile, StatsFilter } from "@radar/shared";

/** Nombres en español para mostrar (heurística 2: el lenguaje del usuario). */
export const PROFILE_LABELS: Readonly<Record<Profile, string>> = {
  backend: "Backend",
  frontend: "Frontend",
  fullstack: "Full Stack",
  mobile: "Mobile",
  data: "Datos",
  devops: "DevOps",
  qa: "QA / Testing",
  ml_ai: "Machine Learning / IA",
  security: "Seguridad",
  fde: "Forward Deployed Engineer",
  other: "Otro",
};

export const PROFILE_OPTIONS = PROFILES.map((value) => ({ value, label: PROFILE_LABELS[value] }));

function isItProfile(profile: SectorProfile): profile is Profile {
  return (PROFILES as readonly string[]).includes(profile);
}

/** Nombre legible de un perfil de cualquier sector (IT o Administración). */
export function profileLabel(profile: SectorProfile): string {
  return isItProfile(profile) ? PROFILE_LABELS[profile] : (ADMIN_ROLE_NAMES[profile] ?? profile);
}

/** Perfiles del sector Administración, con los nombres del catálogo compartido. */
export const ADMIN_PROFILE_OPTIONS = ADMIN_PROFILES.map((value) => ({
  value,
  label: ADMIN_ROLE_NAMES[value] ?? value,
}));

/** Lee los filtros de la URL; lo inválido se ignora en vez de romper la página. */
export function parseFilters(searchParams: Record<string, string | string[] | undefined>): StatsFilter {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const candidate = {
    profile: first("profile") || undefined,
    country: first("country") || undefined,
    jobType: first("jobType") || undefined,
    workMode: first("workMode") || undefined,
    seniority: first("seniority") || undefined,
    days: first("days") || undefined,
  };
  const parsed = StatsFilterSchema.safeParse(candidate);
  return parsed.success ? parsed.data : StatsFilterSchema.parse({});
}
