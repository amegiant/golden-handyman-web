import { expect, test } from "@playwright/test";
import { load } from "cheerio";
import { business } from "../src/config/business";
import { getPage, paths } from "../src/content/pages";
import { isService } from "../src/content/types";

test("canonical HTML, estimate forms and all internal page fragments resolve", async ({ request }, info) => {
  test.skip(info.project.name !== "390", "HTTP results are independent of screen width.");
  test.setTimeout(120_000);
  const docs = [...paths, "/partners/"];
  const anchors = new Map<string, Set<string>>();
  const links: { path: string; href: string; target: string; fragment: string }[] = [];
  for (const path of docs) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    const $ = load(await response.text());
    await response.dispose();
    const canonical = business.origin + path;
    expect($('link[rel="canonical"]'), path).toHaveLength(1);
    expect($('link[rel="canonical"]').attr("href"), path).toBe(canonical);
    expect($("main h1"), path).toHaveLength(1);
    const ids = $("[id]").map((_, el) => el.attribs.id!).get();
    const targets = new Set(ids);
    expect(targets.size, path).toBe(ids.length);
    anchors.set(path, targets);
    const page = getPage(path);
    const form = $('main form[data-intent="estimate"]');
    if (page && (page.kind === "city" || isService(page.kind))) {
      expect(form, path).toHaveLength(1);
      expect($('#request-estimate form[data-intent="estimate"]'), path).toHaveLength(1);
    }
    if (form.length) {
      expect(form.find('textarea[name="message"][required]'), path).toHaveLength(1);
      expect(form.find('input[type="file"][name="photos"]'), path).toHaveLength(1);
      expect($("main .project-fields"), path).toHaveLength(0);
      expect($("main").text(), path).not.toMatch(/anything else\?|optional details field|does not accept photo attachments/i);
    }
    $("a[href]").each((_, el) => {
      const href = el.attribs.href!;
      const url = new URL(href, canonical);
      if (url.origin !== business.origin || /^\/(?:wp-content\/uploads|media)\//.test(url.pathname)) return;
      links.push({ path, href, target: url.pathname, fragment: decodeURIComponent(url.hash.slice(1)) });
    });
  }
  // Old search results may still point to subheadings the new menus do not reference.
  expect(anchors.get("/services/assembly-home-safety/")?.has("assembly-brands")).toBe(true);
  const tv = anchors.get("/tv-mounting-in-the-denver-area/")!;
  expect(tv.has("gh-project-carousel-1925-title")).toBe(true);
  expect(tv.has("gh-tv-planner-title")).toBe(true);
  const missing = links.filter(({ target, fragment }) =>
    !anchors.has(target) || (fragment && !anchors.get(target)!.has(fragment)));
  expect(missing).toEqual([]);
});
