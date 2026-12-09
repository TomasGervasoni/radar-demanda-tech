import { describe, expect, it } from "vitest";
import { cached, createTtlCache } from "./ttl-cache.ts";

describe("caché con TTL", () => {
  it("reutiliza el valor hasta vencer", async () => {
    let time = 0;
    let calls = 0;
    const cache = createTtlCache<number>(50, () => time);
    const loader = async () => ++calls;
    await expect(cached(cache, "k", loader)).resolves.toBe(1);
    await expect(cached(cache, "k", loader)).resolves.toBe(1);
    time = 51;
    await expect(cached(cache, "k", loader)).resolves.toBe(2);
  });
  it("comparte cargas simultáneas", async () => {
    const cache = createTtlCache<number>(1000);
    let resolve: ((value: number) => void) | undefined;
    let calls = 0;
    const loader = () => { calls++; return new Promise<number>((done) => { resolve = done; }); };
    const a = cached(cache, "k", loader);
    const b = cached(cache, "k", loader);
    expect(calls).toBe(1);
    resolve?.(5);
    await expect(Promise.all([a, b])).resolves.toEqual([5, 5]);
  });
  it("no guarda errores", async () => {
    const cache = createTtlCache<number>(1000);
    await expect(cached(cache, "k", async () => { throw new Error("falló"); })).rejects.toThrow();
    await expect(cached(cache, "k", async () => 8)).resolves.toBe(8);
  });
});
