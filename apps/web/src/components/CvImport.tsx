"use client";

import { useState } from "react";
import { z } from "zod";
import { CvImportResultSchema, buildCvPrompt, cvNames, parseCvJson } from "@radar/shared";
import type { CvImportResult, CvJson } from "@radar/shared";
import { apiFetch } from "@/lib/client";

/**
 * Importar el perfil desde el CV sin dar claves ni mandar el CV a nuestro servidor: el usuario copia el prompt,
 * lo usa con su CV en la IA que prefiera y pega (o sube) el JSON que le devuelve. Se valida, se muestra
 * una vista previa y recién al confirmar se carga al perfil.
 */
export function CvImport({ onImported }: { onImported: () => void }) {
  const [prompt, setPrompt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState("");
  const [cv, setCv] = useState<CvJson | null>(null);
  const [preview, setPreview] = useState<CvImportResult | null>(null);
  const [busy, setBusy] = useState<"prompt" | "preview" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function copyPrompt() {
    setError(null);
    setBusy("prompt");
    try {
      const catalog = prompt === null ? await apiFetch("/api/competencies/names", z.array(z.string())) : null;
      const full = prompt ?? buildCvPrompt(catalog ?? []);
      setPrompt(full);
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("No pudimos copiar automáticamente. Seleccioná el texto del prompt y copialo a mano.");
    } finally {
      setBusy(null);
    }
  }

  async function review() {
    setError(null);
    setDone(null);
    setPreview(null);
    setBusy("preview");
    try {
      const parsed = parseCvJson(text);
      setCv(parsed);
      setPreview(
        await apiFetch("/api/me/competencies/from-cv", CvImportResultSchema, {
          method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ names: cvNames(parsed), preview: true }),
        }),
      );
    } catch (err) {
      setCv(null);
      setError(err instanceof Error ? err.message : "No pudimos leer el JSON.");
    } finally {
      setBusy(null);
    }
  }

  async function confirm() {
    if (cv === null) return;
    setError(null);
    setBusy("save");
    try {
      const result = await apiFetch("/api/me/competencies/from-cv", CvImportResultSchema, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ names: cvNames(cv) }),
      });
      setDone(`Listo: cargamos ${result.added.length} competencias en tu perfil.`);
      setPreview(null);
      setCv(null);
      setText("");
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos cargar tu perfil.");
    } finally {
      setBusy(null);
    }
  }

  async function onFile(file: File | undefined) {
    if (file !== undefined) setText(await file.text());
  }

  return (
    <section aria-labelledby="cv-titulo" className="space-y-3 rounded-md border border-gray-700 p-4 md:col-span-2">
      <h2 id="cv-titulo" className="text-lg font-semibold">Cargar tu perfil desde tu CV</h2>
      <p className="text-sm text-gray-400">
        <strong>Sin subir tu CV acá:</strong> lo procesás vos con tu IA y nosotros solo recibimos el resultado.
      </p>

      <ol className="space-y-4 text-sm text-gray-300">
        <li>
          <p className="font-medium">1. Copiá el prompt</p>
          <button type="button" onClick={() => void copyPrompt()} disabled={busy === "prompt"}
            className="mt-1 inline-flex items-center gap-2 rounded-md border border-gray-600 px-3 py-2 text-sm font-medium">
            <span aria-hidden="true">{copied ? "✓" : "⧉"}</span>
            {copied ? "¡Prompt copiado!" : busy === "prompt" ? "Preparando…" : "Copiar prompt"}
          </button>
          {prompt !== null && (
            <details className="mt-2 text-xs text-gray-500">
              <summary className="cursor-pointer">Ver el prompt</summary>
              <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-gray-800 p-2">{prompt}</pre>
            </details>
          )}
        </li>
        <li>
          <p className="font-medium">2. Subí tu CV y el prompt a tu IA</p>
          <p className="text-gray-500">ChatGPT, Gemini, Claude o la que prefieras. Te va a devolver un JSON.</p>
        </li>
        <li>
          <p className="font-medium">3. Pegá o subí el JSON</p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} spellCheck={false}
            aria-label="JSON que devolvió la IA" placeholder="Pegá acá lo que te devolvió la IA"
            className="mt-1 block w-full rounded-md border border-gray-600 p-2 font-mono text-xs bg-gray-900 text-white placeholder-gray-500" />
          <label className="mt-2 block text-gray-500">
            …o subí el archivo .json{" "}
            <input type="file" accept="application/json,.json,.txt" onChange={(e) => void onFile(e.target.files?.[0])} className="text-sm" />
          </label>
        </li>
        <li>
          <p className="font-medium">4. Revisá y confirmá</p>
          <button type="button" onClick={() => void review()} disabled={busy !== null || text.trim() === ""}
            className="mt-1 rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            {busy === "preview" ? "Revisando…" : "Revisar antes de cargar"}
          </button>
        </li>
      </ol>
      <p className="text-xs text-gray-500">No se carga tu nivel de seniority: lo decide quien contrata.</p>

      {error !== null && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {done !== null && <p role="status" className="text-sm text-emerald-400">{done}</p>}

      {preview !== null && cv !== null && (
        <div className="space-y-2 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
          <p><strong>Se van a cargar ({preview.added.length}):</strong> {preview.added.map((a) => a.name).join(", ") || "nada"}.</p>
          {preview.unknown.length > 0 && (
            <p className="text-amber-400"><strong>No están en nuestro catálogo (se omiten):</strong> {preview.unknown.join(", ")}.</p>
          )}
          {cv.languages.length > 0 && (
            <p>Idiomas detectados: {cv.languages.map((l) => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(", ")}. Hoy se guarda el idioma, no el nivel.</p>
          )}
          {cv.education.length > 0 && (
            <p>Formación detectada (solo informativa, no se guarda): {cv.education.map((e) => `${e.title}${e.status ? ` (${e.status})` : ""}`).join("; ")}.</p>
          )}
          <button type="button" onClick={() => void confirm()} disabled={busy !== null || preview.added.length === 0}
            className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            {busy === "save" ? "Cargando…" : "Confirmar y cargar a mi perfil"}
          </button>
        </div>
      )}
    </section>
  );
}
