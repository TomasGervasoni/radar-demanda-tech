import type { TechMatcher } from "./enrich.ts";
import { kindForMention, NICE_HEADER, REQUIRED_HEADER } from "./light.ts";

export type RequirementKind = "required" | "nice_to_have";

/** Detecta menciones de inglés que expresan nivel o capacidad requerida. */
export function detectEnglish(text: string): { found: boolean; kind: RequirementKind } {
  const patterns = [
    /\b(ingl[eé]s|english)\b[^.\n]{0,40}\b(avanzado|intermedio|fluido|fluente|fluida|t[eé]cnico|b1|b2|c1|c2|conversacional|nivel|level|proficiency|fluency|advanced|intermediate|required|requerido|excluyente)\b/i,
    /\b(advanced|fluent|professional|business|working|strong|good|excellent)\s+(level of\s+)?english\b/i,
    /\bingl[eé]s\b\s*(\(|:|-)\s*(b1|b2|c1|c2)/i,
    /\benglish\s*\(written and spoken\)/i,
  ];
  const match = patterns.map((pattern) => pattern.exec(text)).find((item) => item !== null);
  if (match === undefined) return { found: false, kind: "required" };
  const context = text.slice(Math.max(0, match.index - 80), Math.min(text.length, match.index + match[0].length + 80));
  return { found: true, kind: /(deseable|valorable|plus|nice to have|a plus|se valora|preferred|bonus)/i.test(context) ? "nice_to_have" : "required" };
}

/** Regex global de un matcher: la barrera final pasa a lookahead para que el separador siguiente siga disponible. */
function globalRe(matcher: TechMatcher): RegExp {
  const source = matcher.re.source.replace(/\(\[\^a-z0-9\+#\]\|\$\)$/, "(?=[^a-z0-9+#]|$)");
  return new RegExp(source, matcher.re.flags.replace("g", "") + "g");
}

const ALTERNATIVE_CUE = /(al menos (una|uno) de|any of|one of|alguna de|alguno de|cualquiera de)[^\n.]{0,60}$/i;

/**
 * Busca cadenas de competencias que el aviso ofrece como opciones equivalentes: "Katalon o Selenium",
 * "AWS, GCP o Azure", "React/Vue", "Python y/o Go" o una lista de comas precedida por "al menos una de".
 * Una lista solo con comas ("Python, Go, Rust") NO es de alternativas.
 */
export function findAlternatives(text: string, matchers: readonly TechMatcher[]): number[][] {
  const mentions: { id: number; start: number; end: number }[] = [];
  for (const matcher of matchers) {
    for (const match of text.matchAll(globalRe(matcher))) {
      const start = match.index + (match[1]?.length ?? 0);
      mentions.push({ id: matcher.id, start, end: start + (match[2]?.length ?? 0) });
    }
  }
  mentions.sort((a, b) => a.start - b.start || a.end - b.end);
  const groups: number[][] = [];
  let run: typeof mentions = [];
  let alternative = false;
  const flush = () => {
    const ids = [...new Set(run.map((mention) => mention.id))];
    const first = run[0];
    const cue = first !== undefined && ALTERNATIVE_CUE.test(text.slice(Math.max(0, first.start - 100), first.start));
    if (ids.length >= 2 && (alternative || cue)) groups.push(ids);
    run = [];
    alternative = false;
  };
  for (const mention of mentions) {
    const previous = run.at(-1);
    if (previous !== undefined) {
      const separator = text.slice(previous.end, mention.start);
      const linked = separator.length <= 14 && /^\s*(,|\/|,?\s*(y\/o|and\/or|or|o|ó)|\s)\s*$/i.test(separator);
      if (!linked) flush();
      else if (/(\/|y\/o|and\/or|\bor\b|\bo\b|ó)/i.test(separator)) alternative = true;
    }
    run.push(mention);
  }
  flush();
  return groups;
}

/** Resuelve el tipo por encabezado cercano; sin encabezados conserva el valor actual. */
export function refineKind(text: string, title: string, matcher: TechMatcher, currentKind: RequirementKind): RequirementKind {
  if (matcher.re.test(title)) return "required";
  const re = new RegExp(matcher.re.source.replace("(^|", "(^|(?<![a-z0-9+#.])"), matcher.re.flags.replace("g", "") + "g");
  const match = re.exec(text);
  if (match === null) return currentKind;
  const before = text.slice(0, match.index);
  const required = [...before.matchAll(new RegExp(REQUIRED_HEADER.source, "gi"))].at(-1)?.index ?? -1;
  const nice = [...before.matchAll(new RegExp(NICE_HEADER.source, "gi"))].at(-1)?.index ?? -1;
  if (required === -1 && nice === -1) return currentKind;
  return required > nice ? kindForMention(text, match.index, title, matcher) : "nice_to_have";
}
