import { describe, expect, it } from "vitest";
import { aliasKey } from "./repository.ts";

describe("aliasKey", () => {
  it("normaliza mayúsculas y espacios para encontrar el alias (RN-03)", () => {
    expect(aliasKey("  ReactJS ")).toBe("reactjs");
    expect(aliasKey("Spring   Boot")).toBe("spring boot");
  });
});
