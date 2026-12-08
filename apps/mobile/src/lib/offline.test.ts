import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { FeedItem } from "@radar/shared";
import { enqueue, flushQueue, newCompatible, readCache, readQueue, saveCache, type KeyValueStore } from "./offline.ts";

// Borrador de Ollama corregido: usaba estados de seguimiento inexistentes y mocks sin importar.
const memoryStore = (): KeyValueStore => {
  const map = new Map<string, string>();
  return { getItem: async (k) => map.get(k) ?? null, setItem: async (k, v) => { map.set(k, v); } };
};
class NetErr extends Error {}
const isNetworkError = (e: unknown) => e instanceof NetErr;
const item = (id: number, coverage: number): FeedItem => ({
  job: {
    id, title: "Oferta", company: null, source: { slug: "getonboard", name: "Get on Board" }, originalUrl: "https://example.com",
    countries: [], workMode: null, jobType: "employment", seniority: null, salaryMin: null, salaryMax: null, currency: null,
    salaryPeriod: null, publishedAt: "2026-12-01T00:00:00.000Z",
  },
  coverage, missing: [], bonus: [], notCompared: [], yearsAsked: null, requiresEnglish: false, tracking: null, trackingNote: null,
});

describe("caché sin conexión", () => {
  it("devuelve lo guardado con su fecha y descarta lo que no cumple el esquema", async () => {
    const store = memoryStore();
    await saveCache(store, "k", { n: 1 });
    expect((await readCache(store, "k", z.object({ n: z.number() })))?.data).toEqual({ n: 1 });
    expect(await readCache(store, "k", z.object({ n: z.string() }))).toBeNull();
    expect(await readCache(store, "otra", z.unknown())).toBeNull();
  });
});

describe("cola de seguimiento", () => {
  it("deja un solo cambio por oferta, el último", async () => {
    const store = memoryStore();
    await enqueue(store, { jobId: 1, status: "favorite" });
    expect(await enqueue(store, { jobId: 1, status: "applied" })).toBe(1);
    expect(await readQueue(store)).toEqual([{ jobId: 1, status: "applied" }]);
  });

  it("envía todo y vacía la cola", async () => {
    const store = memoryStore();
    await enqueue(store, { jobId: 1, status: "favorite" });
    await enqueue(store, { jobId: 2, status: null });
    const sent: number[] = [];
    expect(await flushQueue(store, async (c) => { sent.push(c.jobId); }, isNetworkError)).toEqual({ sent: 2, pending: 0 });
    expect(sent).toEqual([1, 2]);
  });

  it("si se corta la red conserva lo que falta", async () => {
    const store = memoryStore();
    await enqueue(store, { jobId: 1, status: "favorite" });
    await enqueue(store, { jobId: 2, status: "applied" });
    const send = async (c: { jobId: number }) => { if (c.jobId === 2) throw new NetErr(); };
    expect(await flushQueue(store, send, isNetworkError)).toEqual({ sent: 1, pending: 1 });
    expect(await readQueue(store)).toEqual([{ jobId: 2, status: "applied" }]);
  });

  it("descarta lo que la API rechaza y sigue con el resto", async () => {
    const store = memoryStore();
    await enqueue(store, { jobId: 1, status: "favorite" });
    await enqueue(store, { jobId: 2, status: "applied" });
    const send = async (c: { jobId: number }) => { if (c.jobId === 1) throw new Error("404"); };
    expect(await flushQueue(store, send, isNetworkError)).toEqual({ sent: 1, pending: 0 });
  });
});

describe("avisos", () => {
  it("solo las compatibles al 100% que no se avisaron", () => {
    expect(newCompatible([item(1, 100), item(2, 80), item(3, 100)], new Set([3])).map((i) => i.job.id)).toEqual([1]);
  });
});
