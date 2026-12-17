import type pg from "pg";
import { ADMIN_PROFILES, ADMIN_ROLE_NAMES, PROFILES, SECTOR_PROFILES, THRESHOLDS } from "@radar/shared";
import type { MarketRole, Profile, RolesReport, Sector, SectorProfile } from "@radar/shared";
import { recommendCertifications } from "./certifications.ts";
import { buildFilters } from "./filters.ts";
import { competencyCounts, sampleSize } from "./repository.ts";

/** Nombre legible de cada rol. "other" no es un rol: queda afuera del reporte. */
export { ROLE_NAMES } from "./role-names.ts";
import { ROLE_NAMES } from "./role-names.ts";

function isSectorProfile(slug: string): slug is SectorProfile {
  return (PROFILES as readonly string[]).includes(slug) || (ADMIN_PROFILES as readonly string[]).includes(slug);
}

function isItProfile(profile: SectorProfile): profile is Profile {
  return (PROFILES as readonly string[]).includes(profile);
}

function roleName(profile: SectorProfile, sector: Sector): string {
  if (sector === "it") return isItProfile(profile) ? ROLE_NAMES[profile] : profile;
  return ADMIN_ROLE_NAMES[profile] ?? profile;
}

/** Qué define a cada rol: sus tecnologías y habilidades más incluidas y las certificaciones que cubren esas tecnologías. */
export async function rolesReport(db: pg.Pool, days: number | undefined, sector: Sector): Promise<RolesReport> {
  const reportDays = days ?? THRESHOLDS.wildcardDays;
  const roles: MarketRole[] = [];
  for (const slug of SECTOR_PROFILES[sector]) {
    if (slug === "other" || !isSectorProfile(slug)) continue;
    const { where, params } = buildFilters({ profile: slug, days: reportDays }, sector);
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
      slug, name: roleName(slug, sector), sampleSize: total, insufficientData,
      technologies: shares.filter((s) => s.competency.type === "technology").slice(0, 10),
      skills: shares.filter((s) => s.competency.type === "soft_skill").slice(0, 4),
      certifications: recommendCertifications(techShares, undefined, 6),
    });
  }
  roles.sort((a, b) => b.sampleSize - a.sampleSize || a.name.localeCompare(b.name));
  return { days: reportDays, roles };
}
