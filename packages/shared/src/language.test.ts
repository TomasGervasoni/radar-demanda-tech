import { describe, expect, it } from "vitest";
import { isEnglishText } from "./language.ts";

describe("isEnglishText", () => {
  it("detecta ofertas en inglés", () => {
    expect(isEnglishText("We are looking for a backend engineer to join our team. You will work with Node and the cloud.")).toBe(true);
  });
  it("no marca como inglés una oferta en español con términos técnicos en inglés", () => {
    expect(isEnglishText("Buscamos un desarrollador backend para sumarse a nuestro equipo. Trabajarás con Node.js, Docker y CI/CD en la nube.")).toBe(false);
  });
});
