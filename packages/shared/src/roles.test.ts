import { describe, expect, it } from "vitest";
import { roleReadiness, roleReadinessText } from "./roles.ts";

describe("roleReadiness", () => {
  it("mantiene los tres estados internos y muestra no recomendado si falta el núcleo", () => {
    expect(roleReadiness({ coreMet: true, coverage: 0.5 })).toBe("ready");
    expect(roleReadiness({ coreMet: false, coverage: 0.99 })).toBe("almost");
    expect(roleReadiness({ coreMet: false, coverage: 0.59 })).toBe("not-yet");
    expect(roleReadinessText({ coreMet: false, coverage: 0.99 })).toBe("Todavía no: te faltan requisitos indispensables");
    expect(roleReadinessText({ coreMet: false, coverage: 0.59 })).toBe("Todavía no: te faltan requisitos indispensables");
  });
  it("listo si cumple al 100% alguna oferta real del rol, y lo dice", () => {
    const fit = { coreMet: false, coverage: 0.3, compatibleJobs: 2 };
    expect(roleReadiness(fit)).toBe("ready");
    expect(roleReadinessText(fit)).toContain("2 ofertas al 100%");
  });
});
