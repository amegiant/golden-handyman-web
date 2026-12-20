import { load } from "cheerio";
import { expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage } from "@/content/pages";
import { renderMarkdown } from "@/content/public-html";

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
