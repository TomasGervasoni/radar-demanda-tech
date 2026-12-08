import { describe, expect, it } from "vitest";
import type { MarketRole } from "@radar/shared";
import { rankRoleFits, scoreRoleFit } from "./role-fit.ts";

const item = (id: number, name: string, share: number, type: "technology" | "soft_skill" = "technology") =>
  ({ competency: { id, name, type }, jobs: 0, share });
const role = (slug: string, techs: [string, number][]): MarketRole => ({
  slug, name: slug, sampleSize: 50, insufficientData: false,
  technologies: techs.map(([n, s], i) => item(i, n, s)), skills: [], certifications: [],
});

describe("scoreRoleFit", () => {
  it("pesa cada conocimiento por cuánto lo piden las ofertas del rol", () => {
    const devops = role("devops", [["Docker", 0.6], ["AWS", 0.3], ["Kubernetes", 0.1]]);
    const fit = scoreRoleFit(devops, new Set(["Docker"]));
    expect(fit.coverage).toBe(0.6);
    expect(fit.have).toEqual(["Docker"]);
    expect(fit.missing).toEqual(["AWS", "Kubernetes"]);
  });

  it("alcanza para postularse cuando tiene el núcleo (≥ 50% de las ofertas), aunque falte lo menos pedido", () => {
    const devops = role("devops", [["Docker", 0.6], ["AWS", 0.55], ["Kubernetes", 0.1]]);
    expect(scoreRoleFit(devops, new Set(["Docker", "AWS"])).coreMet).toBe(true);
    expect(scoreRoleFit(devops, new Set(["Docker"])).coreMet).toBe(false);
  });

  it("el núcleo cuenta lo indispensable: lo solo deseable no frena el 'listo'", () => {
    const r = role("be", [["Node", 0.9], ["Docker", 0.8]]);
    r.technologies[0] = { ...r.technologies[0]!, jobs: 45, requiredJobs: 40 };
    r.technologies[1] = { ...r.technologies[1]!, jobs: 40, requiredJobs: 5 }; // casi siempre deseable
    expect(scoreRoleFit(r, new Set(["Node"])).coreMet).toBe(true);
  });

  it("ordena los roles de mejor a peor encaje y omite los de pocos datos", () => {
    const a = role("a", [["Python", 1]]);
    const b = role("b", [["Docker", 1]]);
    const c = { ...role("c", [["Python", 1]]), insufficientData: true };
    const ranked = rankRoleFits([b, c, a], new Set(["Python"]));
    expect(ranked.map((r) => r.slug)).toEqual(["a", "b"]);
  });
});
