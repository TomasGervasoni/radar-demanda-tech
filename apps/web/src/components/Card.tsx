import type { HTMLAttributes } from "react";

/** Superficie semántica para agrupar contenido relacionado. */
export function Card({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      {...props}
      className={`rounded-card border border-line bg-surface p-4 shadow-card sm:p-5 ${className}`}
    />
  );
}
