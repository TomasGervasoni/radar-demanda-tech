"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, AuthResponseSchema } from "@/lib/client";

// Borrador de Ollama corregido: el try/catch quedaba afuera de la transición (los errores
// no se mostraban), useTransition venía de next/navigation y faltaba el estado de las pestañas.
type Mode = "login" | "register";

const LABELS: Record<Mode, { tab: string; submit: string; pending: string }> = {
  login: { tab: "Ingresar", submit: "Ingresar", pending: "Ingresando…" },
  register: { tab: "Crear cuenta", submit: "Crear cuenta", pending: "Creando cuenta…" },
};

const inputClass =
  "mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await apiFetch(`/api/auth/${mode}`, AuthResponseSchema, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        router.push("/perfil");
        router.refresh();
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) setError("Ese email ya tiene cuenta. Probá ingresar.");
        else setError(err instanceof Error ? err.message : "Algo salió mal. Probá de nuevo.");
      }
    });
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <div role="tablist" aria-label="Tipo de acceso" className="mb-6 flex gap-2">
        {(Object.keys(LABELS) as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => { setMode(m); setError(null); }}
            className={`flex-1 rounded-full px-4 py-2 text-sm ${mode === m ? "bg-emerald-700 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            {LABELS[m].tab}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium text-gray-700">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Contraseña
          <input
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          {mode === "register" && <span className="mt-1 block text-xs text-gray-500">Mínimo 8 caracteres.</span>}
        </label>
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {pending ? LABELS[mode].pending : LABELS[mode].submit}
        </button>
      </form>
      {error !== null && (
        <p role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
