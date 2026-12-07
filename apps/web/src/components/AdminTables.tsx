"use client"

import { apiFetch } from "@/lib/client";
import { useEffect, useState, useCallback } from "react";
import { z } from "zod";
import { AuditEntrySchema, ImportRunSchema, type AuditEntry, type ImportRun } from "@radar/shared";

// Borrador de Ollama corregido: usaba OkSchema como función, redefinía el esquema de auditoría
// y casteaba los errores con "as Error".


export function ImportRuns() {
  const [imports, setImports] = useState<ImportRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchImports = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiFetch("/api/admin/imports", z.array(ImportRunSchema));
      setImports(response);
    } catch (error) {
      setError(error instanceof Error ? error : new Error("No pudimos cargar los datos."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImports();
  }, [fetchImports]);

  if (loading) return <div className="animate-pulse" aria-busy="true"></div>;
  if (error) return <p role="alert" className="text-red-500">{error.message}</p>;

  return (
    <table className="w-full border-collapse">
      <caption className="sr-only">Resumen de Importaciones</caption>
      <thead>
        <tr>
          <th>Fuente</th>
          <th>Inicio</th>
          <th>Duración</th>
          <th>Estado</th>
          <th>Nuevas</th>
          <th>Actualizadas</th>
          <th>Errores</th>
        </tr>
      </thead>
      <tbody>
        {imports.map(importRun => (
          <tr key={importRun.id}>
            <td>{importRun.source}</td>
            <td>{new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" }).format(new Date(importRun.startedAt))}</td>
            <td>{importRun.finishedAt ? `${(new Date(importRun.finishedAt).getTime() - new Date(importRun.startedAt).getTime()) / 1000}s` : ""}</td>
            <td>
              <span className={`px-2 py-1 rounded-full ${
                importRun.status === "running" ? "bg-amber-100 text-amber-800" :
                importRun.status === "succeeded" ? "bg-green-100 text-green-800" :
                importRun.status === "failed" ? "bg-red-100 text-red-800" : ""
              }`}>
                {importRun.status === "running" ? "En curso" :
                importRun.status === "succeeded" ? "OK" :
                importRun.status === "failed" ? "Falló" : ""}
              </span>
              {importRun.status === "failed" && importRun.errorMessage && <p className="text-red-500 text-sm">{importRun.errorMessage}</p>}
            </td>
            <td>{importRun.newCount}</td>
            <td>{importRun.updatedCount}</td>
            <td>{importRun.errorCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AuditLog() {
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAuditLog = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiFetch("/api/admin/audit", z.array(AuditEntrySchema));
      setAuditLog(response);
    } catch (error) {
      setError(error instanceof Error ? error : new Error("No pudimos cargar los datos."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLog();
  }, [fetchAuditLog]);

  if (loading) return <div className="animate-pulse" aria-busy="true"></div>;
  if (error) return <p role="alert" className="text-red-500">{error.message}</p>;

  if (auditLog.length === 0) return <p role="status" className="text-gray-500">Todavía no hay acciones registradas</p>;

  const actionMap: Record<AuditEntry["action"], string> = {
    approve_competency: "Aprobó competencia",
    merge_competency: "Fusionó competencia",
    reject_competency: "Descartó competencia",
    edit_requirements: "Corrigió requisitos"
  };

  return (
    <ul>
      {auditLog.map(auditEntry => (
        <li key={auditEntry.id}>
          <p>{new Intl.DateTimeFormat("es").format(new Date(auditEntry.createdAt))}</p>
          <p>{auditEntry.adminEmail}</p>
          <p>{actionMap[auditEntry.action]}</p>
          <p>{auditEntry.target}</p>
        </li>
      ))}
    </ul>
  );
}

