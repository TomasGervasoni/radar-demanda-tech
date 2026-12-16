// La sincronización diaria no debe aplicar migraciones ni cambiar el orden del pipeline.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../../../", import.meta.url);
const packageJson = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as {
  scripts: Record<string, string>;
};
const workflow = readFileSync(new URL(".github/workflows/sync-diario.yml", root), "utf8");
const syncCloud = packageJson.scripts["sync:cloud"];

if (syncCloud === undefined) throw new Error("Falta el script sync:cloud");

describe("sincronización diaria", () => {
  it("no ejecuta migraciones de producción", () => {
    expect(syncCloud).not.toContain("db:migrate:prod");
  });

  it("conserva exactamente el orden de las cinco operaciones", () => {
    expect(syncCloud).toBe([
      "npm run import:prod -w @radar/api",
      "npm run ml:export",
      "npm run ml:train",
      "npm run classify:light",
      "npm run refine",
    ].join(" && "));
  });

  it("el workflow diario ejecuta sync:cloud", () => {
    expect(workflow).toMatch(/^\s*- run: npm run sync:cloud\s*$/m);
  });

  it("el workflow no agrega una migración independiente", () => {
    const runSteps = workflow.split("\n").filter((line) => /^\s*- run:/.test(line));
    expect(runSteps.some((step) => step.includes("db:migrate"))).toBe(false);
  });
});
