import { expect, it } from "vitest";
import { getPage, paths } from "./pages";
import { prepareDocument } from "./document";
import { visibleQuestions } from "./questions";

const city = "/services/service-areas/centennial/";
const addresses = paths.filter(path => path.startsWith(city));
const localServices = addresses.filter(path => path !== city);

it("lists each Centennial service once and keeps its general alternative out of the city directory", () => {
  const $ = prepareDocument(getPage(city)!);
  const links = $(".gh-prose a[href]").map((_, node) => $(node).attr("href")).get();
  expect(localServices.length).toBeGreaterThan(0);
  for (const path of localServices) {
    const slug = path.slice(city.length);
    const choices = links.filter(href => href.endsWith("/" + slug));
    expect(choices, path).toEqual([path]);
  }
  for (const href of links.filter(value => value.startsWith("/"))) {
    expect(paths).toContain(href);
  }
});

it.each(addresses)("keeps local navigation and estimate instructions consistent on %s", path => {
  const page = getPage(path)!;
  const $ = prepareDocument(page);
  expect($("h1")).toHaveLength(1);
  expect($("h1").text()).toBe(page.h1);
  expect(page.openGraph["og:title"]).toEqual([page.title]);
  expect(page.openGraph["og:description"]).toEqual([page.description]);
  expect(page.schema.find(node => node["@type"] === "WebPage")).toMatchObject({
    name: page.title, description: page.description, url: page.canonical,
  });
  const fragments = $(".gh-page-contents a").map((_, node) => $(node).attr("href")).get();
  expect(fragments.length).toBeGreaterThan(0);
  for (const fragment of fragments) expect($(fragment), fragment).toHaveLength(1);
  const questions = visibleQuestions($).map(entry => entry.question.toLowerCase());
  expect(new Set(questions).size).toBe(questions.length);
  expect(questions.length).toBeGreaterThan(0);
  expect($(".gh-actions .gh-request").length).toBeGreaterThan(0);
  for (const button of $(".gh-actions .gh-request")) expect($(button).attr("href")).toBe("#request-estimate");
  expect($.text()).not.toMatch(/use contact (?:for|if)|contact with photos|use the contact form instead|anything else\?/i);
  if (path !== city) expect($(`.gh-service-aside a[href="${city}"]`)).toHaveLength(1);
});
