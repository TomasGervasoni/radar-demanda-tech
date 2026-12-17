"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Sector } from "@radar/shared";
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
  const [sector, setSector] = useState<Sector | "">("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        if (sector === "") {
          setError("Seleccioná IT o Administración para continuar.");
          return;
        }
        await apiFetch(`/api/auth/${mode}`, AuthResponseSchema, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password, sector }),
        });
        router.push(sector === "admin" ? "/administracion" : "/perfil");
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
        <fieldset>
          <legend className="text-sm font-medium text-gray-700">Sector</legend>
          <p id="sector-help" className="mt-1 text-xs text-gray-500">
            Elegí el espacio donde querés ingresar. No se comparten datos entre sectores.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2" aria-describedby="sector-help">
            {([{ value: "it", label: "IT" }, { value: "admin", label: "Administración" }] as const).map((option) => (
              <label
                key={option.value}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                  sector === option.value
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-gray-300 text-gray-700 hover:border-accent"
                }`}
              >
                <input
                  type="radio"
                  name="sector"
                  value={option.value}
                  required
                  checked={sector === option.value}
                  onChange={() => { setSector(option.value); setError(null); }}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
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
