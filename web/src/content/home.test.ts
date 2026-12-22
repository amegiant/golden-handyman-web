import { load } from "cheerio";
import { expect, it } from "vitest";
import { business } from "@/config/business";
import { projects, smallJobs } from "@/config/popular-services";
import { getPage, paths } from "./pages";
import { renderMarkdown } from "./public-html";
import { visibleQuestions } from "./questions";
import { cityLinks } from "./service-layout";

const home = getPage("/")!;
const $ = load(renderMarkdown(home.body), null, false);
const hrefs = (selector: string) => $(selector).toArray().map(link => $(link).attr("href")!);

it("opens the Services menu half with small jobs and half with bigger projects", () => {
  expect(smallJobs).toHaveLength(8);
  expect(projects).toHaveLength(8);
  const links = [...smallJobs, ...projects].map(({ href }) => href);
  expect(new Set(links).size).toBe(16);
  for (const href of links) expect(paths).toContain(href);
});

it("speaks about experience and an easy request, and leaves job sizes to the menu", () => {
  const words = $.text().replace(/\s+/g, " ");
  expect(words).toContain("10 years of experience and over 3,500 clients");
  expect(words).toContain("discounts for seniors, military personnel and people with disabilities");
  expect(words).not.toMatch(/\b(?:big|bigger|large|small) (?:and small|or small|jobs?|projects?|fixes)\b/i);
  expect(words.split(" ").length).toBeGreaterThan(900);
  expect(visibleQuestions($).map(({ question }) => question)).toEqual(expect.arrayContaining([
    "How much does a handyman cost in Denver?", "What are the red flags when hiring a handyman?",
    "Do I need a handyman or a contractor?",
  ]));
});

it("links to working pages only, with every city and each service overview one step away", () => {
  for (const href of hrefs("a[href^='/']")) expect(paths, href).toContain(new URL(href, business.origin).pathname);
  expect(hrefs(".home-cities a").sort()).toEqual(cityLinks.map(({ href }) => href).sort());
  expect(hrefs(".home-lessons nav a")).toHaveLength(10);
  expect(hrefs(".home-guide a").every(href => getPage(href)?.kind === "article")).toBe(true);
});

it("lists the same cities and jobs for search engines as the page shows", () => {
  const company = home.schema.find(node => node["@type"] === "Organization")!;
  const areas = (company.areaServed as { name: string }[]).map(({ name }) => name);
  expect(areas).toEqual(cityLinks.map(({ label }) => label + ", CO").sort());
  const catalog = company.hasOfferCatalog as { itemListElement: { itemOffered: { name: string; url: string } }[] };
  expect(catalog.itemListElement.map(({ itemOffered }) => [itemOffered.name, itemOffered.url])).toEqual(
    $(".home-lessons h3 a").toArray().map(link => [$(link).text(), business.origin + $(link).attr("href")]));
});
