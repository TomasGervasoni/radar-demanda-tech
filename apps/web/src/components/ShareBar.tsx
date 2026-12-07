// Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude.
interface ShareBarProps {
    label: string;
    share: number;
    detail?: string | undefined;
}

export function ShareBar({ label, share, detail }: ShareBarProps) {
    const roundedShare = Math.round(share * 100);
    const barWidth = `${roundedShare}%`;

    return (
        <div role="meter" aria-valuenow={roundedShare} aria-valuemin={0} aria-valuemax={100} aria-label={`${label}: ${roundedShare}%`} className="w-full">
            <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-gray-900">{label}</span>
                <span className="text-sm tabular-nums text-gray-700">{roundedShare}%</span>
            </div>
            <div className="w-full mt-1 bg-gray-200 rounded-full h-2">
                <div className="bg-emerald-600 rounded-full h-2" style={{ width: barWidth }}></div>
            </div>
            {detail && <span className="block text-xs text-gray-600 mt-1">{detail}</span>}
        </div>
    );
}

