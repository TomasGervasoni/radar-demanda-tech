import { SOURCE_SLUGS } from "@radar/shared";

/**
 * Punto de entrada de la API del Radar de demanda tech.
 */
function main(): void {
  console.log(`Radar de demanda tech: fuentes habilitadas ${SOURCE_SLUGS.join(", ")}`);
}

main();
