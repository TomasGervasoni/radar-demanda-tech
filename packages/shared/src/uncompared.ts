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
    label: "residencia o permiso de trabajo",
    pattern: /work authorization|authorized to work|permiso de trabajo|must (?:reside|be located|live)|residir en|residencia en|visa sponsorship/i,
  },
];

export const TITLE_ACCEPTS_STUDENTS = "título: acepta estudiantes o carrera en curso";
export const TITLE_OR_EQUIVALENT = "título universitario (o experiencia equivalente)";
export const TITLE_REQUIRED = "título universitario finalizado";

const STUDENT = /\b(?:estudiantes?|cursando|carrera en curso|estudiante avanzado|[uú]ltimos? (?:a[ñn]os?|materias)|students?|currently (?:pursuing|enrolled)|undergraduate|pursuing a)\b/i;
const EQUIVALENT = /equivalent (?:experience|practical)|o experiencia equivalente|equivalente|or equivalent|or related experience/i;
const DEGREE = /\b(?:bachelor|degree|master|licenciatura|ingenier[ií]a en|t[ií]tulo|carrera universitaria|graduad[oa]|egresad[oa]|titulad[oa])\b/i;

/** Qué dice la oferta sobre el título: acepta estudiantes, lo pide finalizado o acepta experiencia equivalente. null si no lo menciona. */
export function detectTitle(text: string): string | null {
  if (!DEGREE.test(text) && !STUDENT.test(text)) return null;
  if (STUDENT.test(text)) return TITLE_ACCEPTS_STUDENTS;
  if (EQUIVALENT.test(text)) return TITLE_OR_EQUIVALENT;
  return TITLE_REQUIRED;
}

export function detectUncompared(text: string): string[] {
  const found = CHECKS.filter((c) => c.pattern.test(text)).map((c) => c.label);
  const title = detectTitle(text);
  if (title === null) return found;
  // El título va antes que la residencia, como en la lista original.
  const at = found.indexOf("residencia o permiso de trabajo");
  found.splice(at === -1 ? found.length : at, 0, title);
  return found;
}

const YEARS = /\b(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|a[ñn]os?|anos)\b/gi;

/** Años de experiencia que pide la oferta (el mayor número que aparece junto a "años"/"years"); null si no hay. Tope 20 por ruido ("10 años de historia"). */
export function yearsRequired(text: string): number | null {
  let max: number | null = null;
  for (const m of text.matchAll(YEARS)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 20 && (max === null || n > max)) max = n;
  }
  return max;
}

/** Los años de experiencia del usuario según sus competencias "N+ años de experiencia" (el mayor N), o 0. */
export function userYears(competencyNames: readonly string[]): number {
  let max = 0;
  for (const name of competencyNames) {
    const m = /^(\d{1,2})\+ años de experiencia$/.exec(name);
    if (m !== null) max = Math.max(max, Number(m[1]));
  }
  return max;
}
