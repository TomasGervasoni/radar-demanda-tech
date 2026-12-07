// Borrador generado por Ollama (qwen2.5-coder:7b), revisado y corregido por Claude.
import { z } from "zod";
import { fetchJson } from "./source-adapter.ts";

/** Cotizaciones de ExchangeRate-API (gratis, requiere atribución, no se redistribuyen). */
export const EXCHANGE_RATE_API = "https://open.er-api.com/v6/latest/USD";

export const RatesResponseSchema = z.object({
  result: z.literal("success"),
  time_last_update_unix: z.number(),
  rates: z.record(z.string(), z.number().positive()),
});

export async function fetchUsdRates(): Promise<{ date: Date; rates: Record<string, number> }> {
  const response = await fetchJson(EXCHANGE_RATE_API);
  const data = RatesResponseSchema.parse(response);
  const date = new Date(data.time_last_update_unix * 1000);
  return { date, rates: data.rates };
}

export const HOURS_PER_MONTH = 160;

export function toMonthlyUsd(salary: { salaryMin: number | null; salaryMax: number | null; currency: string | null; salaryPeriod: "hour" | "month" | "year" | null }, unitsPerUsd: number): number | null {
  if (!salary.currency || !salary.salaryPeriod || (salary.salaryMin === null && salary.salaryMax === null)) return null;

  // Promedio si están los dos extremos; si no, el que exista.
  let monto =
    salary.salaryMin !== null && salary.salaryMax !== null
      ? (salary.salaryMin + salary.salaryMax) / 2
      : (salary.salaryMin ?? salary.salaryMax ?? 0);

  switch (salary.salaryPeriod) {
    case "year":
      monto /= 12;
      break;
    case "hour":
      monto *= HOURS_PER_MONTH;
      break;
    case "month":
      break;
    default:
      return null;
  }

  monto /= unitsPerUsd;
  return Math.round(monto * 100) / 100;
}

