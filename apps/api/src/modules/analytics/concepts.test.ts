import { describe, expect, it } from "vitest";
import { CONCEPT_COVERED_BY, CONCEPTS, TEXT_CONCEPTS, conceptOf, coveredByForConcept, textConcepts } from "./concepts.ts";
import { mergeTextConceptCounts } from "./repository.ts";

describe("conceptos de analytics", () => {
  it("agrupa arquitectura y evita falsos positivos", () => {
    expect(conceptOf("Arquitectura en capas")).toBe("Arquitectura de software");
    expect(conceptOf("Arquitectura hexagonal")).toBe("Arquitectura de software");
    expect(conceptOf("Arquitectura de seguridad de la red")).toBeNull();
    expect(conceptOf("Solidity")).toBeNull();
    expect(conceptOf("Principios SOLID")).toBe("SOLID y patrones de diseño");
  });

  it("detecta conceptos en el texto sin falsos positivos", () => {
    expect(textConcepts("Experience with CI/CD, deployment and monitoring")).toEqual(["Despliegue", "Observabilidad y monitoreo"]);
    expect(textConcepts("Modulation of audio signals")).not.toContain("Modularidad");
  });

  it("tiene cobertura para cada concepto de texto y deduplica variantes", () => {
    for (const concept of TEXT_CONCEPTS) expect(CONCEPT_COVERED_BY[concept.name], `Falta ${concept.name}`).toBeDefined();
    for (const concept of CONCEPTS) {
      expect(coveredByForConcept(concept.name, ["Variante A", "Variante A"])).toEqual([...new Set([...(CONCEPT_COVERED_BY[concept.name] ?? []), "Variante A", concept.name])]);
    }
  });

  it("une conteos del catálogo y texto sin duplicar ofertas", () => {
    const counts = mergeTextConceptCounts([
      { job_id: 1, competency_id: 11, competency_name: "Arquitectura en capas", competency_type: "technology" },
      { job_id: 1, competency_id: 12, competency_name: "Arquitectura hexagonal", competency_type: "technology" },
      { job_id: 2, competency_id: 12, competency_name: "Arquitectura hexagonal", competency_type: "technology" },
    ], [
      { job_id: 1, name: "Arquitectura de software" },
      { job_id: 3, name: "Arquitectura de software" },
    ]);
    const architecture = counts.find((item) => item.name === "Arquitectura de software");
    expect(architecture?.jobs.size).toBe(2);
    expect([...architecture?.variants ?? []].sort()).toEqual(["Arquitectura en capas", "Arquitectura hexagonal"]);
  });
});
