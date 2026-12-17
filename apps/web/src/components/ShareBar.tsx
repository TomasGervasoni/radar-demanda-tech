interface ShareBarProps {
  label: string;
  share: number;
  detail?: string | undefined;
  count?: number | undefined;
  total?: number | undefined;
}

/** Barra proporcional para una cantidad o participación real de ofertas. */
export function ShareBar({ label, share, detail, count, total }: ShareBarProps) {
  const roundedShare = Math.round(share * 100);
  const barWidth = `${roundedShare}%`;

  return (
    <div
      role="meter"
      aria-valuenow={count ?? roundedShare}
      aria-valuemin={0}
      aria-valuemax={count === undefined ? 100 : total ?? undefined}
      aria-label={count === undefined ? `${label}: ${roundedShare}%` : `${label}: ${count} de ${total ?? "?"} ofertas`}
      title={count === undefined ? undefined : `${count} de ${total ?? "?"} ofertas`}
      className="w-full min-w-0"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 break-words text-sm font-medium text-foreground">{label}</span>
        <span className="shrink-0 text-sm tabular-nums text-secondary">{count === undefined ? `${roundedShare}%` : `${count} ofertas`}</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: barWidth }} />
      </div>
      {detail && <span className="mt-1.5 block text-xs leading-5 text-muted">{detail}</span>}
    </div>
  );
}
