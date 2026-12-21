import { load } from "cheerio";
import { expect, it } from "vitest";
import { getPage, paths } from "./pages";
import { isService } from "./types";
import { prepareUsability } from "./usability";
import { optionsFor } from "../lib/request-options";

it("places a single trust line near primary actions and removes duplicate notices without altering headings", { timeout: 60_000 }, () => {
  const problems: string[] = [];
  for (const path of paths) {
    const page = getPage(path)!;
    const $ = load(page.body, null, false);
    const headings = () => $("h1,h2,h3").map((_, el) => $(el).text()).toArray();
    const before = headings();
    prepareUsability($, page);
    const project = isService(page.kind) || page.kind === "city";
    if (project || path === "/") expect($(".gh-actions + .slot-trust"), path).toHaveLength(1);
    if (project || $(".slot-estimate").length) {
      if (/use the contact form instead|does not confirm a price or (?:an )?appointment/i.test($.text())) problems.push(path);
    }
    expect($(".slot-estimate + details.project-fields"), path).toHaveLength(0);
    expect($("#request-estimate").text(), path).not.toContain("Choose “Not sure” wherever you need help.");
    expect(headings(), path).toEqual(before);
    if (isService(page.kind)) expect($(".slot-booking-link"), path).toHaveLength(1);
  }
  expect(problems).toEqual([]);
  const service = getPage("/services/plumbing-fixtures/garbage-disposal-installation/")!;
  expect(optionsFor(service)).toContain("Garbage Disposal Installation");
});

it("replaces only the imported controls next to an estimate form", () => {
  const $ = load(`
    <div class="gh-added-faq"><h3>How do I ask?</h3>
      <p>Use the <a href="/contact/#gh-request-section">Contact form</a> or call us.</p></div>
    <a href="/contact/#gh-request-section">Contact form</a>
    <section id="request-estimate">
      <p>A few quick details help us review your request. Choose “Not sure” wherever you need help.</p>
      <p>Include the product model.</p>
      <div class="slot-estimate"></div>
      <details class="project-fields"><summary>Project information</summary>Old fields</details>
      <details><summary>What is included?</summary><p>Labor.</p></details>
    </section>
    <details class="project-fields"><summary>Project information</summary>Other information</details>
  `, null, false);
  prepareUsability($, getPage("/services/drywall-repair/")!);
  expect($(".slot-estimate")).toHaveLength(1);
  expect($("details")).toHaveLength(2);
  expect($("details.project-fields").text()).toContain("Other information");
  expect($("#request-estimate").text()).not.toMatch(/Old fields|Choose “Not sure”/);
  expect($("#request-estimate > p").text()).toBe("Include the product model.");
  expect($(".gh-added-faq a").attr("href")).toBe("#request-estimate");
  expect($(".gh-added-faq p").text()).toBe("Use the estimate form on this page or call us.");
  expect($('a[href="/contact/#gh-request-section"]').text()).toBe("Contact form");
});

it("keeps contact directions when there is no local estimate destination", () => {
  const $ = load('<div class="gh-added-faq"><a href="/contact/#gh-request-section">Contact form</a></div>', null, false);
  prepareUsability($, getPage("/services/drywall-repair/")!);
  expect($("a").attr("href")).toBe("/contact/#gh-request-section");
  expect($("a").text()).toBe("Contact form");
});
