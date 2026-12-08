import { describe, expect, it } from "vitest";
import { recommendCertifications, type CatalogCertification } from "./certifications.ts";

const cert = (name: string, covers: string[], cost: "free" | "paid" = "paid"): CatalogCertification =>
  ({ name, provider: "X", cost, costUsd: null, url: "https://x", covers });

describe("recommendCertifications", () => {
  const shares = new Map([
    ["AWS", { name: "AWS", requiredShare: 0.3, niceShare: 0.1 }],
    ["SQL", { name: "SQL", requiredShare: 0.2, niceShare: 0 }],
  ]);

  it("ordena por lo que piden las ofertas y suma lo que cubre", () => {
    const out = recommendCertifications(shares, [cert("A", ["SQL"]), cert("B", ["AWS", "SQL"])]);
    expect(out.map((c) => c.name)).toEqual(["B", "A"]);
    expect(out[0]?.score).toBe(0.55);
  });
  it("omite certificaciones que no cubren nada pedido", () => {
    expect(recommendCertifications(shares, [cert("C", ["Cobol"])])).toEqual([]);
  });
  it("a igual puntaje, la gratuita va primero", () => {
    const out = recommendCertifications(shares, [cert("Paga", ["SQL"]), cert("Gratis", ["SQL"], "free")]);
    expect(out[0]?.name).toBe("Gratis");
  });
});
