import { describe, expect, it } from "vitest";
import { badgeText } from "./badge.ts";

describe("badgeText", () => {
  it("oculta el globo con 0 o valores inválidos", () => {
    expect(badgeText(0)).toBeNull();
    expect(badgeText(-3)).toBeNull();
    expect(badgeText(Number.NaN)).toBeNull();
  });
  it("muestra el número y topea en 99+", () => {
    expect(badgeText(7)).toBe("7");
    expect(badgeText(99)).toBe("99");
    expect(badgeText(100)).toBe("99+");
    expect(badgeText(1234)).toBe("99+");
  });
});
