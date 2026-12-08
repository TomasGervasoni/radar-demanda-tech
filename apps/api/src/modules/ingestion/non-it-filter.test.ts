import { describe, expect, it } from "vitest";
import { looksNonIt } from "./non-it-filter.ts";

describe("looksNonIt", () => {
  it("descarta roles de negocio", () => {
    expect(looksNonIt("Senior Product Manager - LIMS")).toBe(true);
    expect(looksNonIt("Account Executive, EMEA")).toBe(true);
  });
  it("conserva roles técnicos aunque nombren negocio", () => {
    expect(looksNonIt("Sales Engineer (EU)")).toBe(false);
    expect(looksNonIt("Data Product Manager")).toBe(false);
    expect(looksNonIt("Backend Developer")).toBe(false);
  });
});

describe("looksNonIt (gestión)", () => {
  it("descarta gestión y riesgo sin rol técnico", () => {
    expect(looksNonIt("Senior Manager, Product Management, Risk Decisioning Platform")).toBe(true);
    expect(looksNonIt("Principal ML Scientist – Predictive Toxicology")).toBe(false);
  });
});
