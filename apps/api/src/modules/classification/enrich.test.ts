import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
import { buildMatcher, findMentions, loadMatchers } from "./enrich.ts";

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

describe("loadMatchers", () => {
  it("pide solo competencias aprobadas del sector o compartidas", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await loadMatchers(db, "admin");

    expect(query).toHaveBeenCalledOnce();
    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/c\.sector\s+IN\s*\(\$1,\s*'both'\)/i);
    expect(params).toEqual(["admin"]);
  });
});
