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
          <p role="status" className="rounded bg-emerald-50 p-2 text-sm text-emerald-900">
            Ya tenés {items.length - missing.length} de {items.length}.{" "}
            {missing.length === 0 ? "Cubrís todas." : <>Te faltan: <strong>{missing.slice(0, 6).map((item) => item.competency.name).join(", ")}</strong>.</>}
          </p>
          <p className="text-xs text-gray-600">Amarillo = te falta</p>
        </>
      )}
      <ol className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
        {items.map((item, index) => {
          const have = owned.has(item.competency.id);
          return (
            <li key={item.competency.id} className={loggedIn && !have ? "flex gap-3 rounded border border-amber-300 bg-amber-50 p-2" : "flex gap-3"}>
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
