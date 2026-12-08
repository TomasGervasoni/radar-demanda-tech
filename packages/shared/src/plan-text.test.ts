import { describe, expect, it } from "vitest";
import { planPhrase } from "./plan-text.ts";

describe("planPhrase", () => {
  it("no dice 'aprendé' para la experiencia", () => {
    expect(planPhrase({ name: "+3 años de experiencia", type: "evidence" })).not.toMatch(/Aprendé/);
    expect(planPhrase({ name: "Portfolio", type: "evidence" })).toBe("Armá Portfolio");
    expect(planPhrase({ name: "AWS", type: "technology" })).toBe("Aprendé AWS");
  });
});
