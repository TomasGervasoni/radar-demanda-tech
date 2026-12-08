/**
 * Descarta por título las ofertas que claramente no son de IT (ventas, marketing, RR. HH.,
 * producto, etc.). Si el título también nombra un rol técnico ("Sales Engineer", "Data Product
 * Manager") se conserva: ante la duda, entra y que decida la clasificación.
 */
const NON_IT = /\b(sales|account executive|marketing|recruiter|talent|customer success|accountant|content writer|copywriter|product manager|product management|program manager|project manager|business analyst|people ops|legal|counsel|finance|payroll|business development|office manager|risk|compliance|toxicolog[a-z]*)\b/i;
const IT = /\b(engineer|developer|desarrollador|devops|data|software|programador|analista|qa|sre|security|architect|machine|ml|ai|python|java|react|node|cloud|dba|sysadmin|full.?stack|backend|frontend|ios|android|technical|tech)\b/i;

export function looksNonIt(title: string): boolean {
  return NON_IT.test(title) && !IT.test(title);
}
