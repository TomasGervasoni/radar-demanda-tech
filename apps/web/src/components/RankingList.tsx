"use client";

import type { RankingItem } from "@radar/shared";
import { useOwned } from "./Owned";
import { ShareBar } from "./ShareBar";

const usd = new Intl.NumberFormat("es-AR", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Lista del ranking con el avance personal cuando hay una sesión iniciada. */
export function RankingList({ items, sampleSize }: { items: RankingItem[]; sampleSize: number }) {
  const owned = useOwned();
  const loggedIn = owned.size > 0;
  const missing = items.filter((item) => !owned.has(item.competency.id));

  return (
    <div className="space-y-3">
      {loggedIn && (
        <>
          <p role="status" className="rounded-control border border-success/20 bg-success/10 p-3 text-sm text-success">
            Ya tenés {items.length - missing.length} de {items.length}.{" "}
            {missing.length === 0 ? "Cubrís todas." : <>Te faltan: <strong>{missing.slice(0, 6).map((item) => item.competency.name).join(", ")}</strong>.</>}
          </p>
          <p className="flex items-center gap-2 text-xs text-secondary">
            <span aria-hidden="true" className="h-3 w-3 rounded-sm border border-warning/50 bg-warning/15" />
            Amarillo = te falta
          </p>
        </>
      )}
      <ol className="space-y-4 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
        {items.map((item, index) => {
          const have = owned.has(item.competency.id);
          return (
            <li key={item.competency.id} className={loggedIn && !have ? "flex gap-3 rounded-control border border-warning/35 bg-warning/10 p-3" : "flex gap-3 rounded-control p-3"}>
              <span className="w-6 text-right text-sm tabular-nums text-gray-500">{index + 1}</span>
              <div className="flex-1">
                <ShareBar
                  label={item.competency.name + (have ? " ✓ ya la tenés" : "")}
                  share={item.share}
                  count={item.jobs}
                  total={sampleSize}
                  detail={`${
                    item.avgSalaryUsd === null
                      ? "sin datos de sueldo"
                      : `${usd.format(item.avgSalaryUsd)}/mes promedio (${item.salarySample} con sueldo)`
                  }`}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
