import { describe, expect, it } from "vitest";
import { buildMatcher } from "./enrich.ts";
import { detectEnglish, findAlternatives, refineKind } from "./refine.ts";

const matchers = [
  buildMatcher(1, "Katalon", []), buildMatcher(2, "Selenium", []), buildMatcher(3, "AWS", []),
  buildMatcher(4, "GCP", []), buildMatcher(5, "Azure", []), buildMatcher(6, "Python", []),
  buildMatcher(7, "Go", ["golang"]), buildMatcher(8, "Rust", []), buildMatcher(9, "React", []),
  buildMatcher(10, "Vue", []),
].flatMap((matcher) => matcher === null ? [] : [matcher]);

describe("detectEnglish", () => {
  it("detecta nivel requerido y deseable", () => {
    expect(detectEnglish("Inglés avanzado")).toEqual({ found: true, kind: "required" });
    expect(detectEnglish("English B2 (deseable)")).toEqual({ found: true, kind: "nice_to_have" });
  });
  it("ignora menciones que solo describen el idioma del aviso", () => {
    expect(detectEnglish("Esta oferta está disponible en inglés").found).toBe(false);
    expect(detectEnglish("Job description in English").found).toBe(false);
  });
});

describe("findAlternatives", () => {
  it.each([
    ["Katalon o Selenium", [1, 2]],
    ["AWS, GCP o Azure", [3, 4, 5]],
    ["al menos una de las siguientes: Katalon, Selenium", [1, 2]],
    ["React/Vue", [9, 10]],
    ["Python y/o Golang", [6, 7]],
  ])("detecta alternativas en %s", (text, ids) => {
    expect(findAlternatives(text, matchers)).toEqual([ids]);
  });
  it("no agrupa una lista separada solo por comas", () => {
    expect(findAlternatives("Python, Go, Rust", matchers)).toEqual([]);
  });
});

describe("refineKind", () => {
  it("elige el encabezado de sección más cercano a cada mención", () => {
    const text = "Requisitos: Python sólido. Deseable: Katalon o Selenium.";
    const katalon = matchers.find((matcher) => matcher.id === 1);
    const python = matchers.find((matcher) => matcher.id === 6);
    if (katalon === undefined || python === undefined) throw new Error("Falta matcher de prueba");
    expect(refineKind(text, "QA", katalon, "required")).toBe("nice_to_have");
    expect(refineKind(text, "QA", python, "nice_to_have")).toBe("required");
  });
});
