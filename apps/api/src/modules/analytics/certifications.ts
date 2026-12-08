import type { CertificationSuggestion } from "@radar/shared";

/**
 * Catálogo mantenido a mano de certificaciones reales. Las ofertas casi nunca las nombran, así que
 * se DEDUCEN: cada una declara qué tecnologías cubre (nombres del catálogo de competencias) y se
 * recomienda según cuánto piden esas tecnologías las ofertas del filtro.
 * Los costos son aproximados y orientativos: confirmarlos en la página oficial antes de pagar.
 */
export interface CatalogCertification {
  name: string;
  provider: string;
  cost: "free" | "paid" | "unknown";
  costUsd: number | null;
  url: string;
  covers: readonly string[];
}

export const CERTIFICATION_CATALOG: readonly CatalogCertification[] = [
  { name: "Jornadas Cloud (curso gratis de AWS, certificado del curso)", provider: "Commit Academy", cost: "free", costUsd: 0, url: "https://www.commitacademy.io/sp/jornadas-cloud-eg", covers: ["AWS"] },
  { name: "AWS Certified Cloud Practitioner", provider: "AWS", cost: "paid", costUsd: 100, url: "https://aws.amazon.com/certification/certified-cloud-practitioner/", covers: ["AWS"] },
  { name: "AWS Certified Solutions Architect – Associate", provider: "AWS", cost: "paid", costUsd: 150, url: "https://aws.amazon.com/certification/certified-solutions-architect-associate/", covers: ["AWS", "Linux", "Microservicios"] },
  { name: "Microsoft Azure Fundamentals (AZ-900)", provider: "Microsoft", cost: "paid", costUsd: 99, url: "https://learn.microsoft.com/credentials/certifications/azure-fundamentals/", covers: ["Azure"] },
  { name: "Google Cloud Digital Leader", provider: "Google Cloud", cost: "paid", costUsd: 99, url: "https://cloud.google.com/learn/certification/cloud-digital-leader", covers: ["Google Cloud"] },
  { name: "Certified Kubernetes Administrator (CKA)", provider: "CNCF", cost: "paid", costUsd: 445, url: "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/", covers: ["Kubernetes", "Docker", "Linux"] },
  { name: "HashiCorp Terraform Associate", provider: "HashiCorp", cost: "paid", costUsd: 70, url: "https://developer.hashicorp.com/certifications/infrastructure-automation", covers: ["Terraform", "CI/CD"] },
  { name: "GitHub Actions", provider: "GitHub", cost: "paid", costUsd: 99, url: "https://examregistration.github.com/certification/GHA", covers: ["GitHub Actions", "Git", "CI/CD"] },
  { name: "Scrum.org Professional Scrum Master I (PSM I)", provider: "Scrum.org", cost: "paid", costUsd: 200, url: "https://www.scrum.org/assessments/professional-scrum-master-i-certification", covers: ["Scrum", "Agile"] },
  { name: "Databricks Data Engineer Associate", provider: "Databricks", cost: "paid", costUsd: 200, url: "https://www.databricks.com/learn/certification/data-engineer-associate", covers: ["Databricks", "Spark", "SQL", "Python"] },
  { name: "Microsoft Power BI Data Analyst (PL-300)", provider: "Microsoft", cost: "paid", costUsd: 165, url: "https://learn.microsoft.com/credentials/certifications/power-bi-data-analyst-associate/", covers: ["Power BI", "SQL", "Excel"] },
  { name: "SnowPro Core", provider: "Snowflake", cost: "paid", costUsd: 175, url: "https://learn.snowflake.com/en/certifications/", covers: ["Snowflake", "SQL"] },
  { name: "PCEP – Certified Entry-Level Python Programmer", provider: "Python Institute", cost: "paid", costUsd: 59, url: "https://pythoninstitute.org/pcep", covers: ["Python"] },
  { name: "freeCodeCamp – Relational Database", provider: "freeCodeCamp", cost: "free", costUsd: 0, url: "https://www.freecodecamp.org/learn/relational-database/", covers: ["SQL", "PostgreSQL", "Bash", "Git", "Linux"] },
  { name: "freeCodeCamp – JavaScript Algorithms and Data Structures", provider: "freeCodeCamp", cost: "free", costUsd: 0, url: "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/", covers: ["JavaScript", "TypeScript", "Node.js"] },
  { name: "freeCodeCamp – Front End Development Libraries", provider: "freeCodeCamp", cost: "free", costUsd: 0, url: "https://www.freecodecamp.org/learn/front-end-development-libraries/", covers: ["React", "Redux", "HTML", "CSS"] },
  { name: "CompTIA Security+", provider: "CompTIA", cost: "paid", costUsd: 392, url: "https://www.comptia.org/certifications/security", covers: ["Linux"] },
  { name: "Oracle Cloud Infrastructure Foundations", provider: "Oracle", cost: "unknown", costUsd: null, url: "https://education.oracle.com/oracle-cloud-infrastructure-foundations-associate/", covers: ["Oracle", "SQL"] },
];

export interface TechShare {
  name: string;
  requiredShare: number;
  niceShare: number;
}

/** Puntaje = Σ (% indispensable + ½ · % deseable) de las tecnologías que cubre. Gratis primero a igualdad. */
export function recommendCertifications(
  shares: ReadonlyMap<string, TechShare>,
  catalog: readonly CatalogCertification[] = CERTIFICATION_CATALOG,
  limit = 6,
): CertificationSuggestion[] {
  const result: CertificationSuggestion[] = [];
  for (const cert of catalog) {
    const covers = cert.covers
      .map((tech) => shares.get(tech))
      .filter((s): s is TechShare => s !== undefined && (s.requiredShare > 0 || s.niceShare > 0))
      .map((s) => ({ technology: s.name, requiredShare: round(s.requiredShare), niceShare: round(s.niceShare) }));
    if (covers.length === 0) continue;
    const score = covers.reduce((a, c) => a + c.requiredShare + c.niceShare / 2, 0);
    result.push({ name: cert.name, provider: cert.provider, cost: cert.cost, costUsd: cert.costUsd, url: cert.url, score: round(score), covers });
  }
  return result
    .sort((a, b) => b.score - a.score || Number(b.cost === "free") - Number(a.cost === "free"))
    .slice(0, limit);
}

const round = (n: number) => Math.round(n * 1000) / 1000;
