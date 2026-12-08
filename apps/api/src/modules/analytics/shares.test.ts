import { describe, expect, it } from "vitest";
import { competencyShares } from "./shares.ts";

describe("competencyShares", () => {
  it("ejemplo de la explicación: 6 ofertas, todas piden Python, 4 Inglés y 3 TypeScript", () => {
    const offers = [
      ["Python", "Inglés", "TypeScript"],
      ["Python", "Inglés", "TypeScript"],
      ["Python", "Inglés", "TypeScript"],
      ["Python", "Inglés"],
      ["Python"],
      ["Python"],
    ];
    const shares = competencyShares(offers);
    expect(shares.get("Python")).toEqual({ jobs: 6, share: 1 });
    expect(shares.get("Inglés")?.share).toBeCloseTo(4 / 6);
    expect(shares.get("TypeScript")).toEqual({ jobs: 3, share: 0.5 });
    // Independientes: la suma supera 100%.
    const total = [...shares.values()].reduce((acc, s) => acc + s.share, 0);
    expect(total).toBeGreaterThan(1);
  });

  it("una competencia repetida dentro de la misma oferta cuenta una sola vez", () => {
    expect(competencyShares([["Python", "Python"], ["Go"]]).get("Python")?.jobs).toBe(1);
  });
});
