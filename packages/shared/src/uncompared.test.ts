import { describe, expect, it } from "vitest";
import { TITLE_ACCEPTS_STUDENTS, TITLE_OR_EQUIVALENT, TITLE_REQUIRED, detectTitle, detectUncompared } from "./uncompared.ts";

describe("detectUncompared", () => {
  it("detecta experiencia, idioma, título y residencia", () => {
    const text = "Requisitos: 3+ years of experience con Node. Inglés avanzado. Bachelor degree. Must reside in Argentina.";
    expect(detectUncompared(text)).toEqual(["años de experiencia", "nivel de idioma (inglés u otro)", "título universitario finalizado", "residencia o permiso de trabajo"]);
  });
  it("devuelve vacío si el texto no menciona nada", () => {
    expect(detectUncompared("Buscamos gente que ame programar")).toEqual([]);
  });
  it("distingue título finalizado, estudiantes y experiencia equivalente", () => {
    expect(detectTitle("Requisito: título universitario en sistemas")).toBe(TITLE_REQUIRED);
    expect(detectTitle("Estudiantes avanzados de ingeniería en sistemas")).toBe(TITLE_ACCEPTS_STUDENTS);
    expect(detectTitle("Bachelor's degree or equivalent experience")).toBe(TITLE_OR_EQUIVALENT);
    expect(detectTitle("Graduado o estudiante avanzado de sistemas")).toBe(TITLE_ACCEPTS_STUDENTS);
    expect(detectTitle("Sin requisitos académicos")).toBeNull();
  });
});
