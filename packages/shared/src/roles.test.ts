import { describe, expect, it } from "vitest";
import { roleReadiness, roleReadinessText } from "./roles.ts";

describe("roleReadiness", () => {
  it("núcleo completo es listo; si no, 60% o más es casi listo", () => {
    expect(roleReadiness({ coreMet: true, coverage: 0.5 })).toBe("ready");
    expect(roleReadiness({ coreMet: false, coverage: 0.99 })).toBe("almost");
    expect(roleReadiness({ coreMet: false, coverage: 0.59 })).toBe("not-yet");
  });
  it("listo si cumple al 100% alguna oferta real del rol, y lo dice", () => {
    const fit = { coreMet: false, coverage: 0.3, compatibleJobs: 2 };
    expect(roleReadiness(fit)).toBe("ready");
    expect(roleReadinessText(fit)).toContain("2 ofertas al 100%");
  });
});
