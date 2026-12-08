import { describe, expect, it, vi } from "vitest";
import { answerQuestion } from "./answer.ts";
import type { FetchLike } from "./answer.ts";
import type { JobHit } from "./search.ts";

const jobs: JobHit[] = [
  {
    id: 7,
    title: "Desarrollador TypeScript",
    company: "Acme",
    source: "Remotive",
    url: "https://example.com/job/7",
    snippet: "Experiencia con TypeScript y Node.js.",
  },
];

function successfulFetch(text: unknown): FetchLike {
  return vi.fn(async () => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  }));
}

describe("answerQuestion", () => {
  it("usa el LLM y envía la clave en el header, no en la URL", async () => {
    const fetchFn = successfulFetch("  La oferta pide TypeScript. [1]  ");

    const result = await answerQuestion("¿Qué tecnología piden?", jobs, {
      apiKey: "secret-key",
      fetchFn,
    });

    expect(result).toEqual({
      answer: "La oferta pide TypeScript. [1]",
      sources: [{ id: 7, title: "Desarrollador TypeScript", company: "Acme", source: "Remotive", url: "https://example.com/job/7" }],
      usedLlm: true,
    });
    const [url, init] = vi.mocked(fetchFn).mock.calls[0] ?? [];
    expect(url).not.toContain("secret-key");
    expect(init?.headers["x-goog-api-key"]).toBe("secret-key");
  });

  it("cae al resumen cuando la respuesta HTTP falla", async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, json: async () => ({}) }));
    const result = await answerQuestion("¿Qué tecnología piden?", jobs, { apiKey: "key", fetchFn });

    expect(result.answer).toContain("resumen sin IA");
    expect(result.usedLlm).toBe(false);
  });

  it("cae al resumen cuando la respuesta no contiene texto", async () => {
    const fetchFn = successfulFetch(undefined);
    const result = await answerQuestion("¿Qué tecnología piden?", jobs, { apiKey: "key", fetchFn });

    expect(result.answer).toContain("resumen sin IA");
    expect(result.usedLlm).toBe(false);
  });

  it("sin apiKey no llama a fetch", async () => {
    const fetchFn = successfulFetch("respuesta");
    const result = await answerQuestion("¿Qué tecnología piden?", jobs, { fetchFn });

    expect(fetchFn).not.toHaveBeenCalled();
    expect(result.usedLlm).toBe(false);
  });

  it("sin ofertas no llama a fetch y responde que no encontró nada", async () => {
    const fetchFn = successfulFetch("respuesta");
    const result = await answerQuestion("¿Qué tecnología piden?", [], { apiKey: "key", fetchFn });

    expect(fetchFn).not.toHaveBeenCalled();
    expect(result.answer).toBe("No encontré ofertas guardadas que coincidan con tu pregunta.");
    expect(result.usedLlm).toBe(false);
  });
});
