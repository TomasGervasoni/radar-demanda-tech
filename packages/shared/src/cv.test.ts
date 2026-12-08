import { describe, expect, it } from "vitest";
import { buildCvPrompt, cvNames, parseCvJson } from "./cv.ts";

describe("parseCvJson", () => {
  it("acepta el JSON dentro de un bloque de código y completa lo que falta", () => {
    const cv = parseCvJson('Acá va:\n```json\n{"technologies":["Python"," SQL "],"languages":[{"name":"Inglés","level":"básico"}]}\n```');
    expect(cv.technologies).toEqual(["Python", "SQL"]);
    expect(cv.soft_skills).toEqual([]);
    expect(cvNames(cv)).toEqual(["Python", "SQL", "Inglés"]);
  });
  it("explica claro cuando no hay JSON", () => {
    expect(() => parseCvJson("hola")).toThrow(/No encontramos un JSON/);
  });
  it("explica claro cuando el JSON está cortado", () => {
    expect(() => parseCvJson('{"technologies": ["Python"')).toThrow(/No encontramos|cortado/);
    expect(() => parseCvJson('{"technologies": ["Python",]}')).toThrow(/cortado/);
  });
  it("explica claro cuando la forma es incorrecta", () => {
    expect(() => parseCvJson('{"technologies": "Python"}')).toThrow(/technologies/);
  });
});

describe("buildCvPrompt", () => {
  it("incluye el catálogo y pide no incluir seniority", () => {
    const p = buildCvPrompt(["React", "Docker"]);
    expect(p).toContain("React, Docker");
    expect(p).toContain("seniority");
  });
});
