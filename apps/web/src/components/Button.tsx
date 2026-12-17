import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | undefined;
}

const VARIANTS = {
  primary: "border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover",
  secondary: "border-line bg-elevated text-foreground hover:border-line-strong hover:bg-line",
  ghost: "border-transparent text-secondary hover:bg-elevated hover:text-foreground",
} as const;

/** Botón nativo con las variantes visuales compartidas. */
export function Button({ variant = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-3.5 py-2 text-sm font-medium transition-colors duration-150 disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    />
  );
}
