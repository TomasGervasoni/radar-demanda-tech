// Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude.
import type { CompetencyType, ShareItem } from "@radar/shared";
import { ShareBar } from "./ShareBar";

interface CompetencyGroupsProps {
  items: ShareItem[];
  total?: number | undefined;
}

const competencyGroups: Record<CompetencyType, string> = {
  technology: 'Tecnologías',
  soft_skill: 'Habilidades blandas',
  certification: 'Certificaciones',
  evidence: 'Evidencia',
};

export function CompetencyGroups({ items, total }: CompetencyGroupsProps) {
  const types = Object.keys(competencyGroups) as CompetencyType[];
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {types.map((type) => {
        const groupItems = items.filter((item) => item.competency.type === type);
        return (
          <section key={type} className="rounded-lg border border-gray-200 bg-white p-4" aria-labelledby={`grupo-${type}`}>
            <h3 id={`grupo-${type}`} className="mb-3 text-lg font-semibold text-gray-900">{competencyGroups[type]}</h3>
            {groupItems.length === 0 ? (
              <p className="text-sm text-gray-600">Ninguna supera el umbral en este filtro.</p>
            ) : (
              <ul className="space-y-3">
                {groupItems.map((item) => (
                  <li key={item.competency.id}>
                    <ShareBar label={item.competency.name} share={item.share} count={item.jobs} total={total} detail={item.requiredJobs === undefined ? undefined : `${item.requiredJobs} como indispensable`} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
