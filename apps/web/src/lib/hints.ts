import type { WildcardProfile } from "@radar/shared";

/** Frase corta con las tecnologías para empezar. */
export function specializeHint(profile: WildcardProfile): string {
  const top = profile.topByType.technology.slice(0, 5).map((i) => i.competency.name + " " + Math.round(i.share * 100) + "%");
  return top.length === 0
    ? ""
    : "Si tenés que elegir en qué especializarte, empezá por: " + top.join(", ") + ".";
}
