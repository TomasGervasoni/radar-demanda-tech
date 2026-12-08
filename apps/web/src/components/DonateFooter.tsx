/** Bloque discreto al final de cada página. Solo aparece si NEXT_PUBLIC_DONATE_URL está configurada. */
export function DonateFooter() {
  const url = process.env["NEXT_PUBLIC_DONATE_URL"];
  if (url === undefined || url === "") return null;
  return (
    <p className="mx-auto max-w-5xl px-4 pb-6 text-center text-xs text-gray-500">
      ¿Te sirvió? <a href={url} target="_blank" rel="noopener noreferrer" className="underline">Apoyá el proyecto</a> con una donación, si querés. Es opcional.
    </p>
  );
}
