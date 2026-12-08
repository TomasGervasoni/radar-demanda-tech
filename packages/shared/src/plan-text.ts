import type { CompetencyType } from "./classification.ts";

/**
 * Frase del plan de aprendizaje según el tipo de competencia: la experiencia no se "aprende" ni el portfolio se
 * "estudia". Tecnologías se aprenden, habilidades se practican, certificaciones se obtienen, evidencia se arma.
 */
export function planPhrase(competency: { name: string; type: CompetencyType }): string {
  const { name, type } = competency;
  if (type === "technology") return `Aprendé ${name}`;
  if (type === "soft_skill") return `Practicá ${name}`;
  if (type === "certification") return `Obtené ${name}`;
  // Evidencia: años de experiencia se acumulan con proyectos; el resto (portfolio, GitHub...) se arma.
  return /(años|years?|experiencia|experience)/i.test(name) ? `Sumá ${name} con proyectos` : `Armá ${name}`;
}
