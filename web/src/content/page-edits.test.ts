import { expect, it } from "vitest";
import { load } from "cheerio";
import { prepareDocument } from "./document";
import { getPage, paths } from "./pages";
import { pageCopy } from "./page-copy";
import { applyEdits, pageEdits, withEdits, type PageEdits } from "./page-edits";
import { visibleQuestions } from "./questions";

const base: PageEdits = {
  version: "v1", modified: "2026-12-26T09:00:00.000Z", title: null, description: null, texts: [], faq: [], photos: [],
};
const id = "a".repeat(64);
const service = "/services/plumbing-fixtures/faucet-replacement/";

it("lists text for every page and shows each edited line exactly where it was", () => {
  const lost: string[] = [];
  for (const path of paths) {
    const page = getPage(path)!;
    const copy = pageCopy(page);
    if (page.kind !== "gallery") expect(copy.blocks.length, path).toBeGreaterThan(0);
    const texts = copy.blocks.map(({ text }) => ({ was: text, now: "Zz " + text }));
    const after = new Set(pageCopy(withEdits(page, { ...base, texts })).blocks.map(({ text }) => text));
    for (const { now } of texts) if (!after.has(now)) lost.push(path + " " + now.slice(0, 80));
  }
  expect(lost).toEqual([]);
}, 120_000);

it("leaves reviews, forms and prices to their own places", () => {
  const all = paths.flatMap(path => pageCopy(getPage(path)!).blocks.map(block => block.text)).join("\n");
  expect(all).not.toMatch(/Trustindex|Choose “Not sure”/);
}, 60_000);

it("changes the search title, description and heading together with their data", () => {
  const page = getPage(service)!;
  const next = withEdits(page, { ...base, title: "New title", description: "New description", texts: [{ was: page.h1!, now: "New heading" }] });
  expect(next).toMatchObject({ title: "New title", description: "New description", h1: "New heading", canonical: page.canonical, path: page.path });
  expect(next.openGraph["og:title"]).toEqual(["New title"]);
  expect(next.schema.find(node => node["@type"] === "WebPage")).toMatchObject({ name: "New title", dateModified: base.modified });
  expect(prepareDocument(next)("h1").text()).toBe("New heading");
});

it("adds a question after the others and keeps links in an edited line", () => {
  for (const path of [service, "/", "/handyman-denver/", "/about/"]) {
    const page = getPage(path)!;
    const before = visibleQuestions(prepareDocument(page));
    const faq = [{ question: "Is this new?", answer: "Yes." }];
    expect(visibleQuestions(prepareDocument(withEdits(page, { ...base, faq }))), path).toEqual([...before, ...faq]);
  }
  const linked = paths.map(path => ({ path, block: pageCopy(getPage(path)!).blocks.find(b => b.links.length) })).find(x => x.block)!;
  const page = getPage(linked.path)!;
  const [label] = linked.block!.links;
  const edit = (now: string) => prepareDocument(withEdits(page, { ...base, texts: [{ was: linked.block!.text, now }] }));
  const count = prepareDocument(page)("a").length;
  expect(edit("Start " + linked.block!.links.join(" and ") + " end.")("a")).toHaveLength(count);
  // A lost link would hurt search, so that change is left out.
  const kept = edit("No link here");
  expect(kept("a")).toHaveLength(count);
  expect(kept.root().text()).toContain(label);
}, 60_000);

it("keeps bold words bold when only a part of them changes", () => {
  const was = "Insured · Guarantee up to 180 days, see terms.";
  const html = (now: string) => {
    const $ = load('<p><strong>Insured · Guarantee up to <em>180 days</em></strong>, see <a href="/terms/">terms</a>.</p>', null, false);
    applyEdits($, { ...base, texts: [{ was, now }] });
    return $.html();
  };
  expect(html("Insured · Guarantee up to 1 year, see terms."))
    .toBe('<p><strong>Insured · Guarantee up to <em>1 year</em></strong>, see <a href="/terms/">terms</a>.</p>');
  expect(html("Bonded · Guarantee up to 180 days, see terms."))
    .toBe('<p><strong>Bonded · Guarantee up to <em>180 days</em></strong>, see <a href="/terms/">terms</a>.</p>');
  // Words outside the bold part stay plain, and a link is never reworded.
  expect(html("Insured · Guarantee up to 180 days, read terms."))
    .toBe('<p><strong>Insured · Guarantee up to <em>180 days</em></strong>, read <a href="/terms/">terms</a>.</p>');
  expect(html("Insured · Guarantee up to 180 days, see rules.")).toContain('see <a href="/terms/">terms</a>.');
  // A line written anew has no words to keep.
  expect(html("New words before terms.")).toBe('<p>New words before <a href="/terms/">terms</a>.</p>');
});

it("puts a new photo in place of the old one", () => {
  const page = getPage(service)!;
  const [photo] = pageCopy(page).photos;
  const photos = [{ was: photo!.src, id, alt: "New faucet", width: 800, height: 600 }];
  expect(pageCopy(withEdits(page, { ...base, photos })).photos[0]).toEqual({ src: "/media/photo/" + id + ".webp", alt: "New faucet" });
  const plain = paths.map(path => getPage(path)!).find(p => p.kind === "article" && pageCopy(p).photos.length)!;
  const was = pageCopy(plain).photos[0]!.src;
  const $ = prepareDocument(withEdits(plain, { ...base, photos: [{ ...photos[0]!, was }] }));
  expect($(`img[src="/media/photo/${id}.webp"]`).attr("alt")).toBe("New faucet");
});

it("accepts plain text only and never reads it as markup", () => {
  const item = { ...base, path: service };
  expect(pageEdits(item)).toEqual(item);
  expect(pageEdits({ ...item, title: " " })).toBeUndefined();
  expect(pageEdits({ ...item, path: "/../x/" })).toBeUndefined();
  expect(pageEdits({ ...item, texts: [{ was: "a", now: "<b>x</b>" }, { was: "a", now: "$80 per hour" }] })!.texts).toEqual([]);
  const page = getPage(service)!;
  const was = pageCopy(page).blocks.at(-1)!.text;
  const html = prepareDocument(withEdits(page, { ...base, texts: [{ was, now: "5 < 6 & more" }] })).html();
  expect(load(html).text()).toContain("5 < 6 & more");
});
