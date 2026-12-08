import type pg from "pg";
import { describe, expect, it, vi } from "vitest";
import { searchJobs } from "./search.ts";

describe("searchJobs", () => {
  it("pasa la pregunta como parámetro y no dentro del SQL", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{
      id: 1,
      title: "React Developer",
      company: null,
      source: "Remotive",
      url: "https://example.com/job/1",
      snippet: "",
    }] });
    const db = { query } as unknown as pg.Pool;
    const question = "React developer";

    await searchJobs(db, question);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, parameters] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).not.toContain(question);
    expect(parameters).toEqual([question, 8]);
  });

  it("reintenta con OR y mapea las filas cuando la búsqueda exacta no encuentra resultados", async () => {
    const rows = [{
      id: 7,
      title: "React Developer",
      company: "Acme",
      source: "Remotive",
      url: "https://example.com/job/7",
      snippet: "Buscamos experiencia con React.",
    }];
    const query = vi.fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows });
    const db = { query } as unknown as pg.Pool;

    const result = await searchJobs(db, "React developer");

    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[1]?.[1]).toEqual(["react | developer", 8]);
    expect(result).toEqual(rows);
  });

  it("devuelve vacío sin reintentar si no quedan palabras útiles", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const db = { query } as unknown as pg.Pool;

    const result = await searchJobs(db, "a + á");

    expect(result).toEqual([]);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
