"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatusSchema, type Status } from "@radar/shared";
import { apiFetch } from "@/lib/client";

function percentage(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

function ProgressBar({ value, label, color = "bg-emerald-600" }: { value: number; label: string; color?: string }) {
  const boundedValue = Math.max(0, Math.min(value, 100));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={boundedValue} className="h-3 overflow-hidden rounded-full bg-gray-200">
      <div className={`h-full ${color}`} style={{ width: `${boundedValue}%` }} />
    </div>
  );
}

export function StatusPanel() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadStatus = useCallback(async () => {
    setUpdating(true);
    try {
      setStatus(await apiFetch("/api/admin/status", StatusSchema));
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No pudimos cargar el estado.");
    } finally {
      setUpdating(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    const interval = window.setInterval(() => void loadStatus(), 10_000);
    return () => window.clearInterval(interval);
  }, [loadStatus]);

  if (!status) {
    if (error) return <div><p role="alert" className="mb-3 text-red-700">{error}</p><button type="button" onClick={() => void loadStatus()} className="min-h-11 rounded bg-emerald-700 px-4 text-white hover:bg-emerald-800">Reintentar</button></div>;
    return <div aria-busy="true" className="h-40 animate-pulse rounded bg-gray-200" />;
  }

  const updatedAt = new Date(status.checkedAt);
  const timeLabel = Number.isNaN(updatedAt.getTime()) ? status.checkedAt : updatedAt.toLocaleTimeString("es-AR");

  return (
    <div className="space-y-4">
      <div className="flex min-h-11 items-center gap-2 text-sm text-gray-600">
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full bg-emerald-500 ${updating ? "animate-pulse" : ""}`} />
        <span>Actualizado a las {timeLabel}</span>
        {error && <span className="ml-auto text-amber-800">Sin conexión con la API, mostrando lo último</span>}
      </div>
      {error && <div className="flex flex-wrap items-center gap-3"><p role="alert" className="text-sm text-red-700">{error}</p><button type="button" onClick={() => void loadStatus()} className="min-h-11 rounded border border-gray-300 px-4 text-sm hover:bg-gray-50">Reintentar</button></div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-gray-200 p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Servicios</h2>
          {status.services.length === 0 ? <p className="text-sm text-gray-500">No hay servicios registrados.</p> : <ul className="space-y-3">{status.services.map((service) => <li key={service.name} className="flex min-h-11 items-center gap-3"><span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${service.ok ? "bg-green-600" : "bg-red-600"}`} /><span className={`text-sm font-medium ${service.ok ? "text-green-800" : "text-red-800"}`}>{service.ok ? "En línea" : "Caído"}</span><span className="text-sm text-gray-700">{service.name}: {service.detail}</span></li>)}</ul>}
        </section>

        <section className="rounded-lg border border-gray-200 p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Clasificación de ofertas</h2>
          <ProgressBar value={percentage(status.jobs.classified, status.jobs.total)} label="Ofertas clasificadas" />
          <p className="mt-2 text-sm">{status.jobs.classified} de {status.jobs.total} ({percentage(status.jobs.classified, status.jobs.total)}%)</p>
          <p className="mt-1 text-sm text-gray-600">{status.jobs.pending} pendientes · {status.jobs.classifiedLastHour} por hora</p>
          {status.jobs.classifiedLastHour > 0 && <p className="mt-1 text-sm text-gray-600">Tiempo estimado restante: {(status.jobs.pending / status.jobs.classifiedLastHour).toFixed(1)} horas</p>}
          {status.jobs.needsReview > 0 && <p className="mt-3 rounded bg-amber-50 p-3 text-sm text-amber-900">{status.jobs.needsReview} para revisar · <Link href="/admin" className="min-h-11 font-medium underline">Revisar en administración</Link></p>}
        </section>

        <section className="rounded-lg border border-gray-200 p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Ollama (GPU)</h2>
          {status.ollama.model ? <dl className="space-y-2 text-sm"><div><dt className="inline font-medium">Modelo cargado: </dt><dd className="inline">{status.ollama.model}</dd></div><div><dt className="inline font-medium">VRAM: </dt><dd className="inline">{status.ollama.vramMb === null ? "No disponible" : `${status.ollama.vramMb} MB`}</dd></div></dl> : <p className="text-sm text-gray-600">Sin modelo cargado (inactivo)</p>}
        </section>

        <section className="rounded-lg border border-gray-200 p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Consumo de IAs</h2>
          <div className="space-y-4">{(["gemini", "codex"] as const).map((tool) => {
            const usage = status.usage.find((item) => item.tool === tool);
            if (!usage) return <p key={tool} className="text-sm text-gray-500">{tool === "gemini" ? "Gemini" : "Codex"}: sin datos</p>;
            const label = tool === "gemini" ? "Gemini" : "Codex";
            return <div key={usage.tool} className="space-y-2"><div className="flex min-h-11 flex-wrap items-center justify-between gap-2"><h3 className="font-medium">{label}</h3><p className="text-sm text-gray-700">{usage.tasksToday} tareas · {usage.tokensToday} tokens hoy</p></div>{usage.limitTasks === null ? <p className="text-sm text-gray-500">sin límite configurado</p> : <><ProgressBar value={percentage(usage.tasksToday, usage.limitTasks)} label={`Uso de límite de tareas de ${label}`} color="bg-blue-600" /><p className="text-sm text-gray-600">{usage.tasksToday} de {usage.limitTasks} tareas</p></>}</div>;
          })}</div>
          <p className="mt-4 border-t border-gray-100 pt-3 text-sm"><a href={status.claudeUsageUrl} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-blue-700 underline">Ver uso en claude.ai</a></p>
        </section>
      </div>
    </div>
  );
}
