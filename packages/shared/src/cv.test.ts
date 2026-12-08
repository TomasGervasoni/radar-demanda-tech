import { describe, expect, it } from "vitest";
import { analyzeCvWithGemini, buildCvPrompt, parseCvResponse } from "./cv.ts";

describe("parseCvResponse", () => {
  it("lee el JSON aunque venga con texto alrededor y quita repetidos", () => {
    expect(parseCvResponse('Claro:\n{"competencies":["Python"," SQL ","Python"]}')).toEqual(["Python", "SQL"]);
  });
  it("falla con claridad si no hay JSON", () => {
    expect(() => parseCvResponse("nada")).toThrow(/legible/);
  });
});

describe("analyzeCvWithGemini", () => {
  const ok = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
  it("cae al siguiente modelo si el primero está saturado", async () => {
    const calls: string[] = [];
    const fetchFn = (async (url: string) => {
      calls.push(String(url));
      return calls.length === 1 ? new Response("{}", { status: 503 }) : ok('{"competencies":["Docker"]}');
    }) as unknown as typeof fetch;
    const names = await analyzeCvWithGemini({ apiKey: "k", pdfBase64: "AA", catalog: ["Docker"], fetchFn });
    expect(names).toEqual(["Docker"]);
    expect(calls).toHaveLength(2);
  });
  it("no reintenta con clave inválida", async () => {
    const fetchFn = (async () => new Response("{}", { status: 403 })) as unknown as typeof fetch;
    await expect(analyzeCvWithGemini({ apiKey: "k", pdfBase64: "AA", catalog: [], fetchFn })).rejects.toThrow(/clave/);
  });
  it("el prompt incluye el catálogo", () => {
    expect(buildCvPrompt(["React"])).toContain("React");
  });
});
