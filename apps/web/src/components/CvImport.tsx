"use client";

import { useState } from "react";
import { z } from "zod";
import { CvImportResultSchema, analyzeCvWithGemini } from "@radar/shared";
import { apiFetch } from "@/lib/client";

type Step = "idle" | "reading" | "analyzing" | "saving" | "done";
const STEP_TEXT: Record<Exclude<Step, "idle" | "done">, string> = {
  reading: "Leyendo el PDF…", analyzing: "Gemini está analizando tu CV (puede tardar unos segundos)…", saving: "Cargando tus competencias…",
};

function toBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/**
 * Analiza el CV con la clave de Gemini del propio usuario. El PDF va del navegador directo a Google;
 * nuestro servidor solo recibe los nombres de competencias. La clave vive solo en memoria.
 */
export function CvImport({ onImported }: { onImported: () => void }) {
  const [apiKey, setApiKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const busy = step !== "idle" && step !== "done";

  async function run() {
    if (file === null || apiKey.trim() === "") return;
    setError(null);
    setSummary(null);
    try {
      setStep("reading");
      const pdfBase64 = toBase64(await file.arrayBuffer());
      const catalog = await apiFetch("/api/competencies/names", z.array(z.string()));
      setStep("analyzing");
      const names = await analyzeCvWithGemini({ apiKey: apiKey.trim(), pdfBase64, catalog });
      setStep("saving");
      const result = await apiFetch("/api/me/competencies/from-cv", CvImportResultSchema, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ names }),
      });
      setSummary(
        `Sumamos ${result.added.length} competencias a tu perfil.` +
          (result.unknown.length > 0 ? ` No están en el catálogo: ${result.unknown.join(", ")}.` : ""),
      );
      setStep("done");
      onImported();
    } catch (err) {
      setStep("idle");
      setError(err instanceof Error ? err.message : "No pudimos analizar tu CV.");
    }
  }

  return (
    <section aria-labelledby="cv-titulo" className="space-y-3 rounded-md border border-gray-200 p-4 md:col-span-2">
      <h2 id="cv-titulo" className="text-lg font-semibold">Cargar competencias desde tu CV (PDF)</h2>
      <p className="text-sm text-gray-700">
        Tu CV <strong>no pasa por nuestro servidor</strong>: va de tu navegador directo a Gemini con tu propia clave gratuita
        (se pide en <a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>)
        y la clave no se guarda. Solo recibimos los nombres de competencias detectadas. No se carga tu nivel: lo decide quien contrata.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          Clave de Gemini
          <input type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
        </label>
        <label className="block text-sm">
          CV en PDF
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full text-sm" />
        </label>
      </div>
      <button type="button" disabled={busy || file === null || apiKey.trim() === ""} onClick={() => void run()}
        className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {busy ? "Analizando…" : "Analizar mi CV"}
      </button>
      {busy && <p role="status" className="text-sm text-gray-700">{STEP_TEXT[step as keyof typeof STEP_TEXT]}</p>}
      {summary !== null && <p role="status" className="text-sm text-emerald-800">{summary}</p>}
      {error !== null && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
}
