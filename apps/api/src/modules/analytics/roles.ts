import type pg from "pg";
import { PROFILES, THRESHOLDS } from "@radar/shared";
import type { Profile, MarketRole, RolesReport } from "@radar/shared";
import { recommendCertifications } from "./certifications.ts";
import { buildFilters, isInsufficient } from "./filters.ts";
import { competencyCounts, sampleSize } from "./repository.ts";

/** Nombre legible de cada rol. "other" no es un rol: queda afuera del reporte. */
export const ROLE_NAMES: Record<Profile, string> = {
  backend: "Backend", frontend: "Frontend", fullstack: "Full Stack", mobile: "Mobile", data: "Datos / Analytics",
  devops: "DevOps / Infraestructura", qa: "QA / Testing", ml_ai: "IA / Machine Learning", security: "Seguridad", fde: "Forward Deployed Engineer", other: "Otro",
};

/** Qué define a cada rol: sus tecnologías y habilidades más incluidas y las certificaciones que cubren esas tecnologías. */
export async function rolesReport(db: pg.Pool, days: number = THRESHOLDS.wildcardDays): Promise<RolesReport> {
  const roles: MarketRole[] = [];
  for (const slug of PROFILES) {
    if (slug === "other") continue;
    const { where, params } = buildFilters({ profile: slug, days });
    const total = await sampleSize(db, where, params);
    const insufficientData = isInsufficient(total, THRESHOLDS.minSample);
    const rows = total === 0 ? [] : await competencyCounts(db, where, params);
    const shares = rows
      .map((r) => ({
        competency: { id: r.competency_id, name: r.competency_name, type: r.competency_type },
        jobs: Number(r.jobs), share: Number(r.jobs) / total, requiredJobs: Number(r.required_jobs),
      }))
      .sort((a, b) => b.share - a.share);
    const techShares = new Map(
      rows.filter((r) => r.competency_type === "technology").map((r) => [r.competency_name, {
        name: r.competency_name,
        requiredShare: Number(r.required_jobs) / total,
        niceShare: (Number(r.jobs) - Number(r.required_jobs)) / total,
      }] as const),
    );
    roles.push({
      slug, name: ROLE_NAMES[slug], sampleSize: total, insufficientData,
      technologies: shares.filter((s) => s.competency.type === "technology").slice(0, 10),
      skills: shares.filter((s) => s.competency.type === "soft_skill").slice(0, 4),
      certifications: recommendCertifications(techShares, undefined, 6),
    });
  }
  return { days, roles };
}
