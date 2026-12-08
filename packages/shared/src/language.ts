const EN = new Set(["the", "and", "with", "for", "you", "our", "will", "your", "to", "of", "in", "is", "are", "we", "or", "an", "be", "that", "have", "this", "as", "on", "at", "from", "experience", "team"]);
const ES = new Set(["el", "la", "de", "y", "con", "para", "en", "los", "las", "que", "un", "una", "por", "del", "se", "es", "al", "o", "su", "como", "más", "tu", "nuestro", "equipo", "experiencia"]);

/** ¿La oferta está escrita en inglés? Cuenta palabras comunes de cada idioma en el texto (título + inicio de la descripción). */
export function isEnglishText(text: string): boolean {
  const words = text.slice(0, 2000).toLowerCase().split(/[^a-záéíóúñü]+/);
  let en = 0;
  let es = 0;
  for (const w of words) {
    if (EN.has(w)) en++;
    if (ES.has(w)) es++;
  }
  return en >= 5 && en > es * 1.5;
}
