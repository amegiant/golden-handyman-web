import { load } from "cheerio";
import { expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage, paths } from "@/content/pages";
import { expandContacts, renderMarkdown } from "@/content/public-html";

function copy(path: string) {
  return load(renderMarkdown(getPage(path)!.body)).text().replace(/\s+/g, " ");
}

it("shows ten years in both About paragraphs and keeps the client count and hours", () => {
  const about = copy("/about/");
  expect(about.match(/\b10 years of experience\b/g)).toHaveLength(2);
  expect(about).not.toMatch(/\b(?:7|seven) years of experience\b/i);
  expect(about).toContain("over 3,500 satisfied clients");
  expect(about).toContain("Open Monday–Saturday 8:30 AM–9:00 PM");
  expect(business.trust).toContain("10 years of experience");
  expect(business.hours.schema).toBe("Mo-Sa 08:30-21:00");
  expect(copy("/privacy/")).toContain("up to 7 years");
});

it.each([["/privacy/", 3], ["/terms/", 2]] as const)(
  "uses the approved company inbox at every contact on %s",
  (path, count) => {
    const addresses = copy(path).match(/[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi);
    expect(addresses).toEqual(Array(count).fill("timgoldenhandsllc@gmail.com"));
  },
);

it("distinguishes the maximum guarantee from the coverage range and other deadlines", () => {
  expect(business.trust).toContain("Workmanship guarantee of up to 180 days");
  const coverage = paths.filter(path => {
    const source = expandContacts(getPage(path)!.body);
    expect(source, path).not.toMatch(/30-day (workmanship |quality )?guarantee/i);
    return source.includes("30 to 180 days");
  });
  expect(coverage).toHaveLength(22);
  for (const path of ["/about/", "/tv-mounting-in-the-denver-area/"]) {
    expect(copy(path)).toContain("up to 180 days");
    expect(copy(path)).toContain("30 to 180 days");
  }
  expect(copy("/privacy/")).toContain("normally within 30 days");
});
