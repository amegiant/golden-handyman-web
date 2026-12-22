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

  it.each([
    ["leaky faucet", "Faucet Replacement"], ["hole in the wall", "Drywall Repair"], ["change a lock", "Deadbolt Installation"],
    ["smoke alarm", "Smoke Detector Installation"], ["couch", "Sofa Assembly"], ["clogged sink", "Sink Drains and Minor Clogs"],
    ["leaking pipe", "Sink Drains and Minor Clogs"], ["shower head", "Showerhead Replacement"], ["door knob", "Door Handle Replacement"],
    ["tv on wall", "TV Mounting"], ["fix my toilet please", "Toilet Repair and Replacement"], ["crack in ceiling", "Drywall Repair"],
    ["install blinds", "Blind Installation"], ["Bob's furniture", "Bob’s Furniture Assembly"],
  ])("understands %j", (query, label) => {
    expect(searchServices(query)[0]?.label).toBe(label);
  });

  it("shows only door services for a broken door and the closest pages when no service fits every word", () => {
    const doors = searchServices("broken door");
    expect(doors.length).toBeGreaterThan(5);
    expect(doors.every(match => /door|deadbolt|screen/i.test(match.label + match.href))).toBe(true);
    expect(searchServices("ikea dresser").map(match => match.label)).toEqual(
      expect.arrayContaining(["Dresser Assembly", "IKEA Furniture Assembly"]));
  });

  it.each(["", "   ", "!?", "nosuchitem", "rekey"])("returns no suggestions for %j", value => {
    expect(searchServices(value)).toEqual([]);
  });
});
