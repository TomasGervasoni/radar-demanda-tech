import { describe, expect, it } from "vitest";
import { detectUncompared } from "./uncompared.ts";

describe("detectUncompared", () => {
  it("detecta experiencia, idioma, título y residencia", () => {
    const text = "Requisitos: 3+ years of experience con Node. Inglés avanzado. Bachelor degree. Must reside in Argentina.";
    expect(detectUncompared(text)).toEqual(["años de experiencia", "nivel de idioma (inglés u otro)", "título o estudios", "residencia o permiso de trabajo"]);
  });
  it("devuelve vacío si el texto no menciona nada", () => {
    expect(detectUncompared("Buscamos gente que ame programar")).toEqual([]);
  });
});
