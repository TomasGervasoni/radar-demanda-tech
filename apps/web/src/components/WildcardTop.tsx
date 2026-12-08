import type { CompetencyType, ShareItem, WildcardProfile } from "@radar/shared";
import { ShareBar } from "./ShareBar";

const TITLES: Record<CompetencyType, string> = {
  technology: "Tecnologías: en qué especializarte",
  soft_skill: "Habilidades",
  certification: "Certificaciones",
  evidence: "Evidencia",
};

/** Una sección del Perfil comodín con su propio top (no comparte lugares con las demás). */
export function TypeSection({ profile, type, hint }: { profile: WildcardProfile; type: CompetencyType; hint?: string }) {
  const items: ShareItem[] = profile.topByType[type];
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={"top-" + type} className="space-y-3 rounded-md border border-gray-200 p-4">
      <h2 id={"top-" + type} className="text-lg font-semibold">{TITLES[type]}</h2>
      {hint !== undefined && <p className="text-sm text-gray-700">{hint}</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {items.map((item) => (
          <li key={item.competency.id}>
            <ShareBar
              label={item.competency.name}
              share={item.share}
              detail={item.jobs + " ofertas la incluyen" + (item.requiredJobs === undefined ? "" : " (" + item.requiredJobs + " como indispensable)")}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Frase corta con las tecnologías para empezar. */
export function specializeHint(profile: WildcardProfile): string {
  const top = profile.topByType.technology.slice(0, 5).map((i) => i.competency.name + " " + Math.round(i.share * 100) + "%");
  return top.length === 0
    ? ""
    : "Si tenés que elegir en qué especializarte, empezá por: " + top.join(", ") + ". Porcentaje = ofertas de IT que la incluyen.";
}
