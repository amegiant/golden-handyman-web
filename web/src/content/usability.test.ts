import { load } from "cheerio";
import { expect, it } from "vitest";
import { getPage, paths } from "./pages";
import { isService } from "./types";
import { prepareUsability } from "./usability";
import { requestOptions } from "../lib/request-options";

it("places a single trust line near primary actions and removes duplicate notices without altering headings", { timeout: 60_000 }, () => {
  const problems: string[] = [];
  for (const path of paths) {
    const page = getPage(path)!;
    const $ = load(page.body, null, false);
    const headings = () => $("h1,h2,h3").map((_, el) => $(el).text()).toArray();
    const before = headings();
    prepareUsability($, page);
    const project = isService(page.kind) || page.kind === "city";
    if (project) expect($(".gh-actions + .slot-trust"), path).toHaveLength(1);
    if (path === "/") expect($(".home-title + .slot-trust + .home-form .slot-estimate")).toHaveLength(1);
    if (project || $(".slot-estimate").length) {
      if (/use the contact form instead|does not confirm a price or (?:an )?appointment/i.test($.text())) problems.push(path);
    }
    expect(headings(), path).toEqual(before);
    if (isService(page.kind)) expect($(".slot-booking-link"), path).toHaveLength(1);
  }
  expect(problems).toEqual([]);
  const service = getPage("/services/plumbing-fixtures/garbage-disposal-installation/")!;
  expect(requestOptions(service).service).toBe("Garbage Disposal Installation");
});
