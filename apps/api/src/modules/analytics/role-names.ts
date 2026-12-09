import type { Profile } from "@radar/shared";

/** Nombre legible de cada perfil; "other" no participa en el ranking de roles. */
export const ROLE_NAMES: Record<Profile, string> = {
  backend: "Backend",
  frontend: "Frontend",
  fullstack: "Full Stack",
  mobile: "Mobile",
  data: "Datos",
  devops: "DevOps",
  qa: "QA",
  ml_ai: "IA/ML",
  security: "Seguridad",
  fde: "Forward Deployed Engineer",
  other: "Otro",
};
