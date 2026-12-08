/**
 * Referencia del cálculo del Perfil comodín: el porcentaje de una competencia es la cantidad de
 * ofertas que la incluyen (en cualquier parte) dividida por el total de ofertas. Cada oferta suma
 * a TODAS las competencias que nombra, por eso los porcentajes son independientes y no suman 100.
 * La consulta SQL de `repository.ts` hace lo mismo sobre la base; este código es la definición
 * legible que verifica el test con el ejemplo de la explicación.
 */
export function competencyShares(offers: readonly (readonly string[])[]): Map<string, { jobs: number; share: number }> {
  const counts = new Map<string, number>();
  for (const offer of offers) {
    for (const name of new Set(offer)) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return new Map([...counts].map(([name, jobs]) => [name, { jobs, share: jobs / offers.length }]));
}
