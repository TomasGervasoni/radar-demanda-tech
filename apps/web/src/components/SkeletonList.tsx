// Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude.
interface SkeletonListProps {
  rows?: number;
  label?: string;
}

export function SkeletonList({ rows = 6, label = "Cargando datos…" }: SkeletonListProps) {
  return (
    <div aria-busy="true" role="status" className="p-4 border border-gray-300 rounded-lg shadow-sm">
      <div className="flex items-center mb-2">
        <div aria-hidden="true" className="animate-spin rounded-full border-2 border-gray-300 border-t-emerald-600 h-5 w-5 mr-2" />
        <p className="text-gray-600 text-sm">{label}</p>
      </div>
      <div className="flex flex-col space-y-2">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} aria-hidden="true" className="space-y-2 animate-pulse">
            <div className="bg-gray-200 rounded h-4 w-1/3" />
            <div className="bg-gray-200 rounded-full h-2 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

