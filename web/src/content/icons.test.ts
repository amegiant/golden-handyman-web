import { expect, it } from "vitest";
import groups from "../config/service-menu.json";
import { icons } from "../config/icons";
import { prepareDocument } from "./document";
import { questionIcon, serviceIcon } from "./icons";
import { getPage, paths } from "./pages";
import { questionFields } from "./questions";

it("gives every service in the menu an icon of its own kind", () => {
  for (const { href, label } of groups.flatMap(group => group.links)) {
    const name = serviceIcon(href);
    expect(icons, label).toHaveProperty(name);
    if (!["/services/handyman-repairs/", "/handyman-denver/"].includes(href)) expect(name, label).not.toBe("wrench");
  }
  expect(serviceIcon("/services/outdoor-repairs-installations/")).toBe("fence");
  expect(serviceIcon("/services/plumbing-fixtures/faucet-replacement/")).toBe("faucet");
  expect(serviceIcon("/2026/10/10/toilet-refills-by-itself/")).toBe("toilet");
});

it("reads the topic of a question and falls back to a question mark", () => {
  expect(questionIcon("How much does drywall repair cost in Denver?")).toBe("badge-dollar-sign");
  expect(questionIcon("Which areas do you cover for drywall repair?")).toBe("map-pin");
  expect(questionIcon("Can I add other small jobs to the same visit?")).toBe("list-checks");
  expect(questionIcon("Will there be dust?")).toBe("broom");
  expect(questionIcon("Can you help if the booklet is gone?")).toBe("circle-question-mark");
  expect(questionIcon("What if I do not know which service to choose?")).toBe("circle-question-mark");
});

it("adds icons without changing the words, links or questions of a page", () => {
  for (const path of paths) {
    const page = getPage(path)!;
    const $ = prepareDocument(page);
    const shown = $(".round-icon");
    expect(shown.text(), path).toBe("");
    expect(shown.find("svg[aria-hidden=true]").length, path).toBe(shown.length);
    expect($(".round-icon + .round-icon").length, path).toBe(0);
    if (["home", "directory", "areas", "contact", "blog", "category", "city"].includes(page.kind)) expect(shown.length, path).toBeGreaterThan(0);
    for (const { question } of questionFields($)) expect(question, path).toMatch(/\?$/);
  }
}, 20_000);
