import { describe, expect, it } from "vitest";
import { buildTopRoles } from "./repository.ts";

describe("buildTopRoles", () => {
  it("excluye other, ordena por cantidad y calcula share sobre el total", () => {
    expect(buildTopRoles([
      { profile: "frontend", jobs: "2" },
      { profile: "other", jobs: "5" },
      { profile: "backend", jobs: "3" },
    ], 10)).toEqual([
      { slug: "backend", name: "Backend", jobs: 3, share: 0.3 },
      { slug: "frontend", name: "Frontend", jobs: 2, share: 0.2 },
    ]);
  });
});
