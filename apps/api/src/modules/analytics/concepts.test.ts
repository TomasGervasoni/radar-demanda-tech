import assert from "node:assert/strict";
import test from "node:test";
import { conceptOf, textConcepts } from "./concepts.ts";
import { mergeTextConceptCounts } from "./repository.ts";

test("agrupa arquitectura y evita falsos positivos", () => {
  assert.equal(conceptOf("Arquitectura en capas"), "Arquitectura de software");
  assert.equal(conceptOf("Arquitectura hexagonal"), "Arquitectura de software");
  assert.equal(conceptOf("Arquitectura de seguridad de la red"), null);
  assert.equal(conceptOf("Solidity"), null);
  assert.equal(conceptOf("Principios SOLID"), "SOLID y patrones de diseño");
});

test("detecta conceptos en el texto sin falsos positivos por límites de palabra", () => {
  assert.deepEqual(textConcepts("Experience with CI/CD, deployment and monitoring"), ["Despliegue", "Observabilidad y monitoreo"]);
  assert.equal(textConcepts("Modulation of audio signals").includes("Modularidad"), false);
});

test("une conteos del catálogo y texto sin duplicar ofertas", () => {
  const counts = mergeTextConceptCounts([
    { job_id: 1, competency_id: 11, competency_name: "Arquitectura en capas", competency_type: "technology" },
    { job_id: 1, competency_id: 12, competency_name: "Arquitectura hexagonal", competency_type: "technology" },
    { job_id: 2, competency_id: 12, competency_name: "Arquitectura hexagonal", competency_type: "technology" },
  ], [
    { job_id: 1, name: "Arquitectura de software" },
    { job_id: 3, name: "Arquitectura de software" },
  ]);
  const architecture = counts.find((item) => item.name === "Arquitectura de software");
  assert.equal(architecture?.jobs, 2);
  assert.equal(architecture === undefined ? 0 : architecture.jobs / 4, 0.5);
});
