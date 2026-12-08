import { describe, expect, it } from "vitest";
import type { FeedItem } from "./user.ts";
import { offersToApply, parseApplyResults } from "./applications.ts";

describe("parseApplyResults", () => {
  it("acepta JSON dentro de un bloque de código y con texto alrededor", () => {
    const text = 'Listo, acá está:\n```json\n{"results":[{"id":5,"status":"applied","note":"ok"}]}\n```\nSuerte';
    const r = parseApplyResults(text);
    expect(r.ok && r.data.results[0]?.status).toBe("applied");
  });
  it("acepta una lista suelta", () => {
    expect(parseApplyResults('[{"id":1,"status":"discarded"}]').ok).toBe(true);
  });
  it("rechaza estados inválidos y texto sin JSON", () => {
    expect(parseApplyResults('{"results":[{"id":1,"status":"hecho"}]}').ok).toBe(false);
    expect(parseApplyResults("hola").ok).toBe(false);
  });
});

describe("offersToApply", () => {
  it("deja solo las de 100% que no están postuladas", () => {
    const item = (coverage: number, tracking: string | null) => ({ coverage, tracking }) as unknown as FeedItem;
    const result = offersToApply([item(100, null), item(99, null), item(100, "applied"), item(100, "pending")]);
    expect(result).toHaveLength(2);
    expect(result.every((i) => i.coverage === 100)).toBe(true);
  });
});
