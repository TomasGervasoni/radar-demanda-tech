import { describe, expect, it } from "vitest";
import { TITLE_ACCEPTS_STUDENTS, TITLE_OR_EQUIVALENT, TITLE_REQUIRED, detectTitle, detectUncompared, userYears, yearsRequired } from "./uncompared.ts";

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

describe("años de experiencia", () => {
  it("toma el mayor número pedido y suma los años cargados del usuario", () => {
    expect(yearsRequired("3+ years with Node, 5 años en cloud")).toBe(5);
    expect(yearsRequired("sin años")).toBeNull();
    expect(userYears(["1+ años de experiencia", "5+ años de experiencia", "Docker"])).toBe(5);
    expect(userYears(["Docker"])).toBe(0);
  });
});
