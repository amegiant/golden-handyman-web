import { describe, expect, it } from "vitest";
import groups from "@/config/service-menu.json";
import { searchServices } from "./service-search";

describe("the service catalog", () => {
  it("keeps all sections and their local trailing-slash links", () => {
    expect(groups).toHaveLength(10);
    const links = groups.flatMap(g => g.links);
    expect(links).toHaveLength(118);
    for (const { href } of links) expect(href).toMatch(/^\/[a-z0-9/-]+\/(#[a-z-]+)?$/);
  });

  it("ranks a matching service before its category and tolerates punctuation", () => {
    const [first] = searchServices("  GARBAGE-disposal ");
    expect(first?.label).toBe("Garbage Disposal Installation");
    expect(first?.href).toBe("/services/plumbing-fixtures/garbage-disposal-installation/");
    expect(searchServices("fixtures disposal")[0]?.href).toBe(first?.href);
  });

  it("avoids duplicate results and preserves overview fragments", () => {
    const matches = searchServices("assembly").map(r => r.href);
    expect(matches).toContain("/services/assembly-home-safety/#assembly-brands");
    expect(new Set(matches).size).toBe(matches.length);
  });

  it.each(["", "   ", "!?", "nosuchitem"])("returns no suggestions for %j", value => {
    expect(searchServices(value)).toEqual([]);
  });
});
