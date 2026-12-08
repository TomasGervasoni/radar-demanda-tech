"use client";

import { useRef, useState } from "react";
import { APPLY_STATUS_LABEL, ApplyOutcomeSchema, FeedSchema, buildApplyPrompt, offersToApply, parseApplyResults } from "@radar/shared";
import type { ApplyResults } from "@radar/shared";
import { apiFetch } from "@/lib/client";

/**
 * Dos acciones para trabajar con cualquier IA (sin APIs ni credenciales): copiar las ofertas con un prompt y pegar
 * de vuelta el JSON de resultados. Antes de guardar hay vista previa y confirmación.
 */
export function ApplyTools({ onImported }: { onImported: () => void }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"copy" | "save" | null>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ApplyResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const titles = useRef(new Map<number, string>());

  const copy = async () => {
    setBusy("copy");
    setMessage(null);
    try {
      const feed = await apiFetch("/api/me/feed?limit=100&offset=0", FeedSchema);
      const items = offersToApply(feed.items);
      for (const i of items) titles.current.set(i.job.id, i.job.title);
      await navigator.clipboard.writeText(buildApplyPrompt(items));
      setMessage(`Copiadas ${items.length} ofertas compatibles al 100% con instrucciones. Pegalas en tu chat de IA.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "No pudimos copiar las ofertas.");
    } finally {
      setBusy(null);
    }
  };

  const review = () => {
    const parsed = parseApplyResults(text);
    setError(parsed.ok ? null : parsed.error);
    setPreview(parsed.ok ? parsed.data : null);
  };

  const save = async () => {
    if (preview === null) return;
    setBusy("save");
    try {
      const outcome = await apiFetch("/api/me/applications", ApplyOutcomeSchema, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(preview),
      });
      setMessage(`Listo: ${outcome.applied} postuladas, ${outcome.discarded} descartadas${outcome.unknown.length > 0 ? `, ${outcome.unknown.length} ids desconocidos` : ""}.`);
      setOpen(false);
      setText("");
      setPreview(null);
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos guardar los resultados.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void copy()} disabled={busy !== null} className="rounded-md border border-emerald-700 px-3 py-1.5 text-sm font-medium text-emerald-800 disabled:opacity-60">
          {busy === "copy" ? "Copiando…" : "Copiar ofertas para tu IA"}
        </button>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700">
          Pegar JSON de resultados
        </button>
      </div>
      {message !== null && <p role="status" className="text-sm text-emerald-800">{message}</p>}
      {open && (
        <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
          <label htmlFor="json-ia" className="text-sm text-gray-700">Pegá acá lo que te devolvió la IA:</label>
          <textarea id="json-ia" value={text} onChange={(e) => { setText(e.target.value); setPreview(null); setError(null); }} rows={5}
            className="w-full rounded border border-gray-300 p-2 font-mono text-xs" placeholder='{"results":[{"id":123,"status":"applied"}]}' />
          {error !== null && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {preview === null ? (
            <button type="button" onClick={review} disabled={text.trim() === ""} className="rounded-md bg-gray-800 px-3 py-1.5 text-sm text-white disabled:opacity-50">Revisar</button>
          ) : (
            <>
              <ul className="max-h-60 space-y-1 overflow-auto text-sm">
                {preview.results.map((r) => (
                  <li key={r.id} className="flex justify-between gap-3">
                    <span className="truncate">{titles.current.get(r.id) ?? `Oferta #${r.id}`}</span>
                    <span className={r.status === "applied" ? "text-emerald-800" : r.status === "discarded" ? "text-red-700" : "text-gray-500"}>{APPLY_STATUS_LABEL[r.status]}</span>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => void save()} disabled={busy !== null} className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm text-white disabled:opacity-60">
                {busy === "save" ? "Guardando…" : `Confirmar ${preview.results.length} cambios`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
