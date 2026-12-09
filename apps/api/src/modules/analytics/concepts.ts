/** Conceptos de ingeniería que agrupan variantes frecuentes del catálogo. */
export const CONCEPTS: { name: string; pattern: RegExp }[] = [
  // Solo se aplica a competencias technology; los límites evitan confundir SOLID con Solidity.
  { name: "Arquitectura de software", pattern: /arquitectur|architecture/i },
  { name: "Diseño de sistemas", pattern: /dise[ñn]o de sistemas|system(s)? design/i },
  { name: "POO / orientación a objetos", pattern: /orientad[oa]s? a objetos|object.oriented|\bOOP\b|\bPOO\b|dise[ñn]o de objetos/i },
  { name: "SOLID y patrones de diseño", pattern: /\bSOLID\b|clean code|patrones de dise[ñn]o|design patterns|\bMVC\b|\bMVVM\b/ },
  { name: "Arquitectura orientada a eventos", pattern: /event.driven|basad[oa]s? en eventos|orientad[oa]s? a eventos/i },
  { name: "Microservicios", pattern: /microservic/i },
];

/** Conceptos que se identifican directamente en el título y la descripción de la oferta. */
export const TEXT_CONCEPTS: { name: string; pattern: RegExp }[] = [
  { name: "LLMs / IA generativa", pattern: /\bLLMs?\b|large language model|IA generativa|generative AI|GenAI/i },
  { name: "Cloud", pattern: /\bcloud\b|\ben la nube\b|\bcomputaci[oó]n en la nube\b/i },
  { name: "Despliegue", pattern: /despliegu|\bdeploy(ment|ments|ing)?\b/i },
  { name: "Planificación", pattern: /planeamiento|planificaci[oó]n|\bplanning\b|\broadmap\b/i },
  { name: "Implementación de soluciones", pattern: /implementaci[oó]n de (soluciones|sistemas|software|aplicaciones)|implementing (solutions|systems)|solution implementation/i },
  { name: "Modularidad", pattern: /modularidad|\bmodular\b|dise[ñn]o modular|c[oó]digo modular/i },
  { name: "Mantenibilidad", pattern: /mantenibilidad|\bmaintainab|c[oó]digo mantenible/i },
  { name: "Observabilidad y monitoreo", pattern: /observabilidad|observability|monitoreo|\bmonitoring\b|visibilidad (de|del) sistema/i },
  { name: "Levantamiento de requerimientos", pattern: /levantamiento de requ|relevamiento de requ|an[aá]lisis de requ|requirements? (gathering|analysis|elicitation)|requerimientos funcionales|functional requirements/i },
  { name: "Bases de datos relacionales (administración y mantenimiento)", pattern: /mantenimiento de bases|administraci[oó]n de bases|database (administration|maintenance)|\bDBA\b|bases de datos relacionales|relational databases?/i },
  { name: "Enriquecimiento de datos", pattern: /enrichment|enriquecimiento de datos|\benrich\b/i },
];

/** Competencias del catálogo que permiten contar cada concepto como cubierto. */
export const CONCEPT_COVERED_BY: Record<string, string[]> = {
  "Cloud": ["AWS", "Azure", "Google Cloud", "Cloud"],
  "Despliegue": ["Docker", "Kubernetes", "CI/CD", "Terraform", "GitHub Actions", "Vercel", "Render"],
  "Observabilidad y monitoreo": ["Grafana", "Prometheus", "Datadog", "Sentry", "Observabilidad"],
  "Planificación": ["Scrum", "Kanban", "Agile", "Metodologías ágiles"],
  "LLMs / IA generativa": ["LLMs", "RAG", "AI Agents", "Prompt Engineering", "LangChain", "OpenAI API", "MCP", "Bases de datos vectoriales"],
  "Implementación de soluciones": ["Proyectos demostrables", "Portfolio", "GitHub"],
  "Modularidad": ["Clean Architecture", "SOLID", "Arquitectura hexagonal", "Microservicios"],
  "Mantenibilidad": ["Clean Code", "SOLID", "Clean Architecture", "Tests automatizados", "Testing"],
  "Levantamiento de requerimientos": ["Análisis de requerimientos", "Comunicación", "Scrum"],
  "Bases de datos relacionales (administración y mantenimiento)": ["PostgreSQL", "MySQL", "SQL", "SQL Server", "Oracle", "SQLite"],
  "Enriquecimiento de datos": ["Python", "ETL", "Pandas"],
  "Arquitectura de software": [],
  "Diseño de sistemas": [],
  "POO / orientación a objetos": [],
  "SOLID y patrones de diseño": [],
  "Arquitectura orientada a eventos": [],
  "Microservicios": ["Microservicios"],
};

/** Completa las variantes del catálogo que se agruparon en un concepto técnico. */
export function coveredByForConcept(name: string, variants: string[]): string[] {
  const names = CONCEPT_COVERED_BY[name] ?? [];
  return [...new Set([...names, ...variants, name])];
}

export function textConcepts(text: string): string[] {
  return TEXT_CONCEPTS.filter((concept) => concept.pattern.test(text)).map((concept) => concept.name);
}

export function conceptOf(competencyName: string): string | null {
  if (/solidity|solid queue|solid cricket/i.test(competencyName)) return null;
  if (/arquitectur|architecture/i.test(competencyName) && /seguridad|informaci[oó]n|salesforce|\baños?\b/i.test(competencyName)) return null;
  if (/dise[ñn]o de sistemas|system(s)? design/i.test(competencyName) && /tierra|carga/i.test(competencyName)) return null;
  return CONCEPTS.find((concept) => concept.pattern.test(competencyName))?.name ?? null;
}
