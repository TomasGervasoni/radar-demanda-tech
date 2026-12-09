import assert from "node:assert/strict";
import test from "node:test";
import { conceptOf } from "./concepts.ts";
import { countDistinct } from "./repository.ts";

test("agrupa arquitectura y evita falsos positivos", () => {
  assert.equal(conceptOf("Arquitectura en capas"), "Arquitectura de software");
  assert.equal(conceptOf("Arquitectura hexagonal"), "Arquitectura de software");
  assert.equal(conceptOf("Arquitectura de seguridad de la red"), null);
  assert.equal(conceptOf("Solidity"), null);
  assert.equal(conceptOf("Principios SOLID"), "SOLID y patrones de diseño");
});

test("cuenta una oferta una vez por concepto y calcula share sobre todas las ofertas", () => {
  const counts = countDistinct([
    { job_id: 1, competency_name: "Arquitectura en capas", competency_type: "technology" },
    { job_id: 1, competency_name: "Arquitectura hexagonal", competency_type: "technology" },
    { job_id: 2, competency_name: "Arquitectura hexagonal", competency_type: "technology" },
  ]);
  const architecture = counts.find((item) => item.name === "Arquitectura de software");
  assert.equal(architecture?.jobs, 2);
  assert.equal(architecture === undefined ? 0 : architecture.jobs / 4, 0.5);
});
