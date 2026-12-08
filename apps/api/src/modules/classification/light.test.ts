import { describe, expect, it } from "vitest";
import { buildMatcher } from "./enrich.ts";
import { techKinds } from "./light.ts";

const matchers = [buildMatcher(1, "Python", []), buildMatcher(2, "Docker", []), buildMatcher(3, "Kafka", [])].flatMap((m) => (m === null ? [] : [m]));

describe("techKinds", () => {
  it("separa indispensable y deseable según la sección y el título", () => {
    const desc = "Sobre nosotros.\nRequisitos:\n- Python sólido\nNice to have:\n- Docker";
    const result = techKinds("Backend Developer", desc, matchers);
    expect(result).toContainEqual({ kind: "required", competencyId: 1 });
    expect(result).toContainEqual({ kind: "nice_to_have", competencyId: 2 });
  });
  it("lo que está en el título es indispensable y sin sección es deseable", () => {
    const result = techKinds("Kafka Engineer", "Trabajamos con Python todos los días.", matchers);
    expect(result).toContainEqual({ kind: "required", competencyId: 3 });
    expect(result).toContainEqual({ kind: "nice_to_have", competencyId: 1 });
  });
});
