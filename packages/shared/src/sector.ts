import { z } from "zod";

/**
 * Sectores aislados de la plataforma: IT y Administración.
 * Vive en su propio módulo (sin imports) para que lo puedan usar el contrato de
 * ofertas y el de clasificación sin depender de los módulos de usuario o de analítica.
 */
export const SectorSchema = z.enum(["it", "admin"]);
export type Sector = z.infer<typeof SectorSchema>;
