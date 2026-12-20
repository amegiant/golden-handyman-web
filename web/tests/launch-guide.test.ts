import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { it, expect } from "vitest";
import { business } from "@/config/business";
import { agents, blocks, files } from "../scripts/parity/launch";

const guide = readFileSync("docs/launch.md", "utf8");

it("assigns the release tasks and keeps the private checklist template unfilled", () => {
  const items = guide.split("\n").filter(line => line.startsWith("- ["));
  expect(items.length).toBeGreaterThan(0);
  for (const item of items) expect(item).toMatch(/^- \[ \] \*\*(Тим|Claude)\*\* .+/);
  const days = [...guide.matchAll(/День (\d+)\b/g)].map(match => Number(match[1]));
  expect(days).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  for (const link of guide.matchAll(/\]\(([^)]+)\)/g)) {
    expect(existsSync(resolve("docs", link[1]!)), link[1]).toBe(true);
  }
});

it("covers every release probe and reuses the pre-switch reference for the live decision", () => {
  for (const value of [...agents.slice(1), ...blocks, ...files, "3б.1", "3б.2", "3б.3", "3б.4", "3б.5",
    "3в.1", "3в.2", "3в.3", "PENDING", "проверить 3б на боевом домене сразу после переключения"]) {
    expect(guide).toContain(value);
  }
  const commands = guide.split("\n").filter(line => line.startsWith("pnpm seo:parity "));
  expect(commands.some(line => line.includes("--production --target " + business.origin + " "))).toBe(true);
  for (const command of commands) {
    expect(command).toContain("--expected reports/approved-blocks.json");
    expect(command).toContain("--counters reports/performance-counters.json");
    expect(command).not.toContain("--live");
  }
});
