// Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
import { describe, expect, it } from "vitest";
import { toMonthlyUsd } from "./exchange-rates.ts";

describe("toMonthlyUsd", () => {
  it("con unitsPerUsd 1 promedia min y max (1000 y 2000 -> 1500)", async () => {
    expect(toMonthlyUsd({ salaryMin: 1000, salaryMax: 2000, currency: "USD", salaryPeriod: "month" }, 1)).toBe(1500);
  });

  it("anual en USD divide por 12 (120000 -> 10000)", async () => {
    expect(toMonthlyUsd({ salaryMin: null, salaryMax: 120000, currency: "USD", salaryPeriod: "year" }, 1)).toBe(10000);
  });

  it("por hora multiplica por 160 (50 -> 8000)", async () => {
    expect(toMonthlyUsd({ salaryMin: 50, salaryMax: null, currency: "USD", salaryPeriod: "hour" }, 1)).toBe(8000);
  });

  it("ARS con unitsPerUsd 1000 (1500000 mensual -> 1500)", async () => {
    expect(toMonthlyUsd({ salaryMin: 1500000, salaryMax: null, currency: "ARS", salaryPeriod: "month" }, 1000)).toBe(1500);
  });

  it("solo max presente", async () => {
    expect(toMonthlyUsd({ salaryMin: null, salaryMax: 1000, currency: "USD", salaryPeriod: "month" }, 1)).toBe(1000);
  });

  it("sin moneda devuelve null", async () => {
    expect(toMonthlyUsd({ salaryMin: 1000, salaryMax: null, currency: null, salaryPeriod: "month" }, 1)).toBeNull();
  });

  it("sin período devuelve null", async () => {
    expect(toMonthlyUsd({ salaryMin: 1000, salaryMax: null, currency: "USD", salaryPeriod: null }, 1)).toBeNull();
  });

  it("sin montos devuelve null", async () => {
    expect(toMonthlyUsd({ salaryMin: null, salaryMax: null, currency: "USD", salaryPeriod: "month" }, 1)).toBeNull();
  });
});

