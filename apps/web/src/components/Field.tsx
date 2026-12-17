import type { ReactNode } from "react";

interface FieldProps {
  id: string;
  label: string;
  children: ReactNode;
}

/** Etiqueta visible y contenedor común para controles de formulario. */
export function Field({ id, label, children }: FieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs font-medium text-secondary">{label}</label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
