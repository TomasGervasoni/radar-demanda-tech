import { describe, expect, it } from "vitest";
import { roleReadiness } from "./roles.ts";

describe("roleReadiness", () => {
  it("núcleo completo es listo; si no, 60% o más es casi listo", () => {
    expect(roleReadiness({ coreMet: true, coverage: 0.5 })).toBe("ready");
    expect(roleReadiness({ coreMet: false, coverage: 0.99 })).toBe("almost");
    expect(roleReadiness({ coreMet: false, coverage: 0.59 })).toBe("not-yet");
  });
});
