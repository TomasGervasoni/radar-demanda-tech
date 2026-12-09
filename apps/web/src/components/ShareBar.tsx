// Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude.
interface ShareBarProps {
    label: string;
    share: number;
    detail?: string | undefined;
    count?: number | undefined;
    total?: number | undefined;
}

export function ShareBar({ label, share, detail, count, total }: ShareBarProps) {
    const roundedShare = Math.round(share * 100);
    const barWidth = `${roundedShare}%`;

    return (
        <div role="meter" aria-valuenow={count ?? roundedShare} aria-valuemin={0} aria-valuemax={count === undefined ? 100 : total ?? undefined} aria-label={count === undefined ? `${label}: ${roundedShare}%` : `${label}: ${count} de ${total ?? "?"} ofertas`} title={count === undefined ? undefined : `${count} de ${total ?? "?"} ofertas`} className="w-full">
            <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-gray-900">{label}</span>
                <span className="text-sm tabular-nums text-gray-700">{count === undefined ? `${roundedShare}%` : `${count} ofertas`}</span>
            </div>
            <div className="w-full mt-1 bg-gray-200 rounded-full h-2">
                <div className="bg-emerald-600 rounded-full h-2" style={{ width: barWidth }}></div>
            </div>
            {detail && <span className="block text-xs text-gray-600 mt-1">{detail}</span>}
        </div>
    );
}

