/** Texto del globo de la pestaña: "99+" si pasa de 99 para no ocupar más dígitos; null (oculto) si es 0. */
export function badgeText(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 99 ? "99+" : String(Math.floor(count));
}
