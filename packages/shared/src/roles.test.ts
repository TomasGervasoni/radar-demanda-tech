import { describe, expect, it } from "vitest";
import { roleReadiness } from "./roles.ts";

describe("roleReadiness", () => {
  it("100% es listo, 60–99% casi listo, menos de 60% todavía no", () => {
    expect(roleReadiness(1)).toBe("ready");
    expect(roleReadiness(0.99)).toBe("almost");
    expect(roleReadiness(0.6)).toBe("almost");
    expect(roleReadiness(0.59)).toBe("not-yet");
  });
});
