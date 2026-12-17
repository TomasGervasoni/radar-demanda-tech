import type { Sector } from "./sector.ts";
import { ADMIN_PROFILES, PROFILES } from "./classification.ts";

/**
 * Roles que se analizan en cada sector. El panel público (IT) no cambia; el panel de
 * Administración usa su propio catálogo de roles administrativos.
 */
export const SECTOR_PROFILES: Record<Sector, readonly string[]> = {
  it: PROFILES,
  admin: ADMIN_PROFILES,
};

/** Nombres legibles de los roles administrativos (el de IT vive en la API, junto al resto de la analítica). */
export const ADMIN_ROLE_NAMES: Record<string, string> = {
  administracion: "Administración",
  contabilidad: "Contabilidad",
  finanzas: "Finanzas",
  rrhh: "Recursos Humanos",
  operaciones: "Operaciones",
  ventas: "Ventas",
  other: "Otro",
};
