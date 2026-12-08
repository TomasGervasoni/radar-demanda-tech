import type { StatsFilter, WildcardProfile } from "@radar/shared";

type Level = NonNullable<StatsFilter["seniority"]>;

/** Interpretación (no es un dato medido): qué suele evaluarse de verdad en la entrevista técnica. */
const INTERPRETATION: Readonly<Record<Level, string>> = {
  junior:
    "Se espera que tengas nociones y bases sólidas de las tecnologías centrales, ganas de aprender y que puedas explicar un proyecto propio. Las listas largas suelen estar sobrecargadas: nadie espera que domines todo.",
  semi_senior:
    "Se espera autonomía: resolver problemas de código con criterio, conocer bien las tecnologías centrales del puesto y tener experiencia real en proyectos. El resto de la lista suele ser deseable.",
  senior:
    "Se espera que resuelvas problemas complejos, decidas arquitectura y tengas experticia profunda en el núcleo del puesto; las tecnologías secundarias se aprenden en el trabajo.",
};

/** Debajo de "lo que piden": lo que realmente se espera, separando datos de interpretación. */
export function Expectations({ profile, level }: { profile: WildcardProfile; level: Level | undefined }) {
  const { avgRequired, avgNice, core, nice, certifications } = profile.expectations;
  const fmt = (items: typeof core) => items.map((i) => `${i.competency.name} (${Math.round(i.share * 100)}%)`).join(", ") || "sin datos suficientes";
  return (
    <section aria-labelledby="espera-titulo" className="space-y-3 rounded-md border border-gray-200 p-4">
      <h2 id="espera-titulo" className="text-lg font-semibold">
        Lo que realmente se espera
      </h2>
      <div>
        <h3 className="text-sm font-medium text-gray-900">Lo que dicen los datos</h3>
        <p className="mt-1 text-sm text-gray-700">
          Cada oferta de este filtro pide en promedio <strong>{avgRequired}</strong> competencias indispensables y{" "}
          <strong>{avgNice}</strong> deseables. </p>
        <p className="mt-1 text-sm text-gray-700">
          <strong>Indispensables más repetidos (núcleo):</strong> {fmt(core)}.
        </p>
        <p className="mt-1 text-sm text-gray-700">
          <strong>Deseables más repetidos (suman pero no descartan):</strong> {fmt(nice)}.
        </p>
      </div>
      <div>
        <h3 className="text-sm font-medium text-gray-900">Interpretación (no es un dato medido)</h3>
        <p className="mt-1 text-sm text-gray-700">
          {level === undefined
            ? "Elegí un nivel arriba (Junior, Semi Senior o Senior) para ver qué suele esperarse en la entrevista técnica."
            : INTERPRETATION[level]}
        </p>
      </div>
      <div>
        <h3 className="text-sm font-medium text-gray-900">Certificaciones recomendadas (deducidas, no salen de las ofertas)</h3>
        <p className="mt-1 text-xs text-gray-600">
          Las ofertas casi nunca nombran certificaciones. Las deducimos: cada una cubre ciertas tecnologías y su puntaje es
          la suma de (% de ofertas que las piden como indispensables + la mitad del % que las piden como deseables).
          Costos aproximados: confirmalos en el sitio oficial.
        </p>
        {certifications.length === 0 ? (
          <p className="mt-1 text-sm text-gray-700">Todavía no hay datos suficientes para recomendar.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {certifications.map((c) => (
              <li key={c.name} className="rounded border border-gray-200 p-2 text-sm">
                <a href={c.url} target="_blank" rel="noreferrer" className="font-medium text-emerald-800 underline">{c.name}</a>{" "}
                <span className="text-gray-600">
                  · {c.provider} · {c.cost === "free" ? "gratis" : c.cost === "paid" ? `pago (~US$ ${c.costUsd ?? "?"}). Esta especialización puede tener costo` : "costo desconocido"}
                </span>
                <div className="text-gray-700">
                  Cubre: {c.covers.map((v) => `${v.technology} (${Math.round(v.requiredShare * 100)}% indisp., ${Math.round(v.niceShare * 100)}% desead.)`).join(", ")} · puntaje {c.score}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
