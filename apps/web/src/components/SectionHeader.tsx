interface SectionHeaderProps {
  id?: string | undefined;
  title: string;
  description?: string | undefined;
  eyebrow?: string | undefined;
}

/** Encabezado común para secciones de contenido analítico. */
export function SectionHeader({ id, title, description, eyebrow }: SectionHeaderProps) {
  return (
    <div>
      {eyebrow !== undefined && (
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-accent">{eyebrow}</p>
      )}
      <h2 id={id} className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      {description !== undefined && <p className="mt-1.5 max-w-3xl text-sm leading-6 text-secondary">{description}</p>}
    </div>
  );
}
