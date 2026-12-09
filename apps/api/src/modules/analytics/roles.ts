import type pg from "pg";
import { PROFILES, THRESHOLDS } from "@radar/shared";
import type { MarketRole, RolesReport } from "@radar/shared";
import { recommendCertifications } from "./certifications.ts";
import { buildFilters } from "./filters.ts";
import { competencyCounts, sampleSize } from "./repository.ts";

/** Nombre legible de cada rol. "other" no es un rol: queda afuera del reporte. */
export { ROLE_NAMES } from "./role-names.ts";
import { ROLE_NAMES } from "./role-names.ts";

/** Qué define a cada rol: sus tecnologías y habilidades más incluidas y las certificaciones que cubren esas tecnologías. */
export async function rolesReport(db: pg.Pool, days: number = THRESHOLDS.wildcardDays): Promise<RolesReport> {
  const roles: MarketRole[] = [];
  for (const slug of PROFILES) {
    if (slug === "other") continue;
    const { where, params } = buildFilters({ profile: slug, days });
    const total = await sampleSize(db, where, params);
    const insufficientData = total === 0;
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
  roles.sort((a, b) => b.sampleSize - a.sampleSize || a.name.localeCompare(b.name));
  return { days, roles };
}
