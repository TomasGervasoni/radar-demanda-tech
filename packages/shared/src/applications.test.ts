import { describe, expect, it } from "vitest";
import { parseApplyResults } from "./applications.ts";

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
