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

export function conceptOf(competencyName: string): string | null {
  if (/solidity|solid queue|solid cricket/i.test(competencyName)) return null;
  if (/arquitectur|architecture/i.test(competencyName) && /seguridad|informaci[oó]n|salesforce|\baños?\b/i.test(competencyName)) return null;
  if (/dise[ñn]o de sistemas|system(s)? design/i.test(competencyName) && /tierra|carga/i.test(competencyName)) return null;
  return CONCEPTS.find((concept) => concept.pattern.test(competencyName))?.name ?? null;
}
