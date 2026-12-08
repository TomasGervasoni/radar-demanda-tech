"use client";
// Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude.

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { FormEvent } from "react";

interface FilterFormProps {
  profiles: { value: string; label: string }[];
  current?: {
    profile?: string | undefined;
    country?: string | undefined;
    jobType?: string | undefined;
    workMode?: string | undefined;
    seniority?: string | undefined;
  };
  showExtra?: boolean | undefined;
}

export function FilterForm({ profiles, current, showExtra }: FilterFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const params = new URLSearchParams();

    for (const [key, value] of formData.entries()) {
      if (typeof value === "string" && value.trim() !== "") {
        params.append(key, value.trim());
      }
    }

    startTransition(() => {
      router.push(`?${params}`);
    });
  };

  const clearFilters = () => {
    startTransition(() => {
      router.push('?');
    });
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Filtros" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <div>
        <label htmlFor="profile" className="block text-sm font-medium text-gray-700">Perfil</label>
        <select
          id="profile"
          name="profile"
          defaultValue={current?.profile || ''}
          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-600 focus:border-emerald-600 border sm:text-sm rounded-md"
        >
          <option value="">Todos los perfiles</option>
          {profiles.map(profile => (
            <option key={profile.value} value={profile.value}>{profile.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="seniority" className="block text-sm font-medium text-gray-700">Nivel</label>
        <select
          id="seniority"
          name="seniority"
          defaultValue={current?.seniority || ''}
          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-600 focus:border-emerald-600 border sm:text-sm rounded-md"
        >
          <option value="">Todos los niveles</option>
          <option value="junior">Junior</option>
          <option value="semi_senior">Semi Senior</option>
          <option value="senior">Senior</option>
        </select>
      </div>
      <div>
        <label htmlFor="country" className="block text-sm font-medium text-gray-700">País</label>
        <input
          type="text"
          id="country"
          name="country"
          placeholder="Ej.: Argentina"
          defaultValue={current?.country || ''}
          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-600 focus:border-emerald-600 border sm:text-sm rounded-md"
        />
      </div>
      {showExtra && (
        <>
          <div>
            <label htmlFor="jobType" className="block text-sm font-medium text-gray-700">Tipo</label>
            <select
              id="jobType"
              name="jobType"
              defaultValue={current?.jobType || ''}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-600 focus:border-emerald-600 border sm:text-sm rounded-md"
            >
              <option value="">Empleo y freelance</option>
              <option value="employment">Empleo</option>
              <option value="freelance">Freelance</option>
            </select>
          </div>
          <div>
            <label htmlFor="workMode" className="block text-sm font-medium text-gray-700">Modalidad</label>
            <select
              id="workMode"
              name="workMode"
              defaultValue={current?.workMode || ''}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-600 focus:border-emerald-600 border sm:text-sm rounded-md"
            >
              <option value="">Todas</option>
              <option value="remote">Remoto</option>
              <option value="hybrid">Híbrido</option>
              <option value="on_site">Presencial</option>
            </select>
          </div>
        </>
      )}
      <div className="flex gap-3 sm:col-span-2 lg:col-span-4">
        <button type="submit" disabled={isPending} className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-600">
          {isPending ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Actualizando…
            </>
          ) : (
            'Aplicar filtros'
          )}
        </button>
        <button type="button" onClick={clearFilters} disabled={isPending} className="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 hover:bg-gray-50">
          Limpiar
        </button>
      </div>
    </form>
  );
}

