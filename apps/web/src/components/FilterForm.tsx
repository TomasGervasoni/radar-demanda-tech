"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "./Button";
import { Field } from "./Field";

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

const CONTROL_CLASS = "block min-h-11 w-full rounded-control border border-line bg-elevated px-3 py-2 text-sm text-foreground shadow-none transition-colors placeholder:text-muted hover:border-line-strong focus:border-accent";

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
      router.push("?");
    });
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Filtros" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <Field id="profile" label="Perfil">
        <select id="profile" name="profile" defaultValue={current?.profile || ""} className={CONTROL_CLASS}>
          <option value="">Todos los perfiles</option>
          {profiles.map((profile) => <option key={profile.value} value={profile.value}>{profile.label}</option>)}
        </select>
      </Field>
      <Field id="seniority" label="Nivel">
        <select id="seniority" name="seniority" defaultValue={current?.seniority || ""} className={CONTROL_CLASS}>
          <option value="">Todos los niveles</option>
          <option value="junior">Junior</option>
          <option value="semi_senior">Semi Senior</option>
          <option value="senior">Senior</option>
        </select>
      </Field>
      <Field id="country" label="País">
        <input type="text" id="country" name="country" placeholder="Ej.: Argentina" defaultValue={current?.country || ""} className={CONTROL_CLASS} />
      </Field>
      {showExtra && (
        <>
          <Field id="jobType" label="Tipo">
            <select id="jobType" name="jobType" defaultValue={current?.jobType || ""} className={CONTROL_CLASS}>
              <option value="">Empleo y freelance</option>
              <option value="employment">Empleo</option>
              <option value="freelance">Freelance</option>
            </select>
          </Field>
          <Field id="workMode" label="Modalidad">
            <select id="workMode" name="workMode" defaultValue={current?.workMode || ""} className={CONTROL_CLASS}>
              <option value="">Todas</option>
              <option value="remote">Remoto</option>
              <option value="hybrid">Híbrido</option>
              <option value="on_site">Presencial</option>
            </select>
          </Field>
        </>
      )}
      <div className="flex flex-col gap-2 min-[420px]:flex-row sm:col-span-2 lg:col-span-4">
        <Button type="submit" disabled={isPending} className="min-[420px]:min-w-36">
          {isPending ? (
            <>
              <svg aria-hidden="true" className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Actualizando…
            </>
          ) : "Aplicar filtros"}
        </Button>
        <Button variant="secondary" onClick={clearFilters} disabled={isPending}>Limpiar</Button>
      </div>
    </form>
  );
}
