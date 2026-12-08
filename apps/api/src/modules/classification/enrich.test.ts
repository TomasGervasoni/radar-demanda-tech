import { describe, expect, it } from "vitest";
import { buildMatcher, findMentions } from "./enrich.ts";

const matchers = [
  buildMatcher(1, "Python", []),
  buildMatcher(2, "SQL", []),
  buildMatcher(3, "Go", ["golang"]),
  buildMatcher(4, "PostgreSQL", ["postgres"]),
  buildMatcher(5, "C", []),
].flatMap((m) => (m === null ? [] : [m]));

describe("findMentions", () => {
  it("encuentra tecnologías dentro de frases largas", () => {
    const text = "JavaScript y/o Python para lógica. SQL (PostgreSQL) y NoSQL.";
    expect(findMentions(text, matchers).map((m) => m.name).sort()).toEqual(["PostgreSQL", "Python", "SQL"]);
  });

  it("no confunde SQL con NoSQL ni Python con una palabra más larga", () => {
    expect(findMentions("Bases NoSQL y pythonic style", matchers)).toEqual([]);
  });

  it("palabras comunes o de una letra solo se aceptan por alias", () => {
    expect(findMentions("Go to market, nivel C-level", matchers)).toEqual([]);
    expect(findMentions("Experiencia con Golang", matchers).map((m) => m.name)).toEqual(["Go"]);
  });
});
