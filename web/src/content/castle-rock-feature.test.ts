import { expect, it } from "vitest";
import { getPage } from "./pages";
import { prepareDocument } from "./document";
import { pageGraph } from "./schema";
import { sitemap } from "../lib/sitemaps";
const path = "/2026/12/30/local-resource-for-homeowners-castle-rock-insurance/";
it("publishes the partner-supplied article without a disclosure paragraph, with ordinary exact links and archive listings", async () => {
  const article = getPage(path)!;
  expect(article.kind).toBe("article");
  const $ = prepareDocument(article);
  expect($("h1").text()).toBe("A Local Resource for Homeowners: Castle Rock Insurance");
  expect($(".entry-content").text()).not.toContain("Local business collaboration:");
  expect($(".entry-content h2").map((_, el) => $(el).text()).get()).toEqual(["Why we’re highlighting Castle Rock Insurance", "A question worth asking after a remodel"]);
  const links = $(".entry-content a").toArray();
  expect(links.map(a => a.attribs.href)).toEqual(["https://castlerockinsurance.com/business-insurance/", "https://castlerockinsurance.com/home-insurance/"]);
  expect(links.map(a => $(a).text())).toEqual(["small business insurance", "home insurance brokers in Colorado"]);
  for (const a of links) {
    const rel = (a.attribs.rel ?? "").toLowerCase().split(/\s+/);
    expect(rel).not.toContain("sponsored");
    expect(rel).not.toContain("nofollow");
    expect(rel).not.toContain("ugc");
  }
  for (const list of ["/blog/", "/category/blog/"]) {
    const listDoc = prepareDocument(getPage(list)!);
    expect(listDoc(".entry-list-item").first().find("h2 a").attr("href")).toBe(path);
  }
  expect((await sitemap("post-sitemap.xml").text())).toContain("https://golden-handyman.com" + path);
  expect(pageGraph(article)["@graph"].find(node => [node["@type"]].flat().includes("BlogPosting"))?.headline).toBe(article.heading);
});
