/**
 * El % de coincidencia solo compara palabras clave (tecnologías, habilidades, etc. indispensables).
 * Esto detecta, en el texto de la oferta, lo que NO se compara para avisar que hay que leerlo.
 */
const CHECKS: { label: string; pattern: RegExp }[] = [
  {
    label: "años de experiencia",
    pattern: /\b\d+\s*\+?\s*(?:-\s*\d+\s*)?(?:years?|a[ñn]os?|anos)\b|years? of experience|a[ñn]os de experiencia/i,
  },
  {
    label: "nivel de idioma (inglés u otro)",
    pattern: /\b(?:fluent|fluency|advanced english|english level|native|b2|c1|c2)\b|ingl[eé]s\s+(?:avanzado|fluido|intermedio|b2|c1|c2|nivel)|nivel de ingl[eé]s/i,
  },
  {
    label: "título o estudios",
    pattern: /\b(?:bachelor|degree|master|licenciatura|ingenier[ií]a en|t[ií]tulo|carrera universitaria|graduado)\b/i,
  },
  {
    label: "residencia o permiso de trabajo",
    pattern: /work authorization|authorized to work|permiso de trabajo|must (?:reside|be located|live)|residir en|residencia en|visa sponsorship/i,
  },
];

export function detectUncompared(text: string): string[] {
  return CHECKS.filter((c) => c.pattern.test(text)).map((c) => c.label);
}
