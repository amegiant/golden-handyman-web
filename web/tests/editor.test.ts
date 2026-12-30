import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { load } from "cheerio";
import { afterEach, expect, it, vi } from "vitest";
import updates from "../content/updates.json" with { type: "json" };
import { features } from "@/config/features";
import { checkReview, editorSource } from "@/content/editor-source";
import { editedPage, visibleCopy } from "@/content/edited-page";
import { editorialPaths, modifiedTimes, publications, publicationTimes } from "@/content/publications";
import { applyReview, edits, fingerprint, publish, replay, type Revision } from "@/content/revisions";
import { getPage } from "@/content/pages";
import { prepareDocument } from "@/content/document";
import { visibleQuestions } from "@/content/questions";
import { auxiliaryGraph, pageGraph } from "@/content/schema";
import { editingAvailable, latestDraft, reviewFile, saveDraft } from "@/server/admin/editor";
import { withStore } from "@/server/admin/storage";
import { mapFor, maps, sitemap } from "@/lib/sitemaps";
import { listed } from "@/lib/indexing";
import { prepareRecord } from "../scripts/prepare-publication";
import { faqMatches } from "../scripts/parity/structured";

const service = "/services/drywall-repair/";
const blog = "/2026/10/09/loose-towel-bar-check-mount/";
const now = new Date("2025-08-10T05:00:00.000Z");
const next = new Date("2025-08-11T06:00:00.000Z");
const extra = { question: "Is this a sample?", answer: "This is a local editing test." };

function fixture() {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_ENV", "staging");
  vi.stubEnv("SITE_ADMIN_MODE", "fixture");
  vi.stubEnv("SITE_EDITOR_MODE", "fixture");
  vi.stubEnv("SITE_ADMIN_ORIGIN", "http://127.0.0.1:8231");
  vi.stubEnv("SITE_ADMIN_GATE", "");
  vi.stubEnv("CRM_SITE_TOKEN", "");
  vi.stubEnv("CRM_PUBLIC_READS", "fixture");
  vi.stubEnv("SITE_DATA_DIR", mkdtempSync(join(tmpdir(), "editor-review-")));
}

function formFor(row: Revision, version = 0) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    path: row.path, base: fingerprint(row), version: String(version),
    title: row.title, description: row.description, h1: row.h1 ?? "",
  })) form.append(key, value);
  for (const pair of [...row.faq, { question: "", answer: "" }]) {
    form.append("question", pair.question);
    form.append("answer", pair.answer);
  }
  return form;
}

afterEach(() => vi.unstubAllEnvs());

it("keeps all switches off, refuses unapproved ledger changes and protects the CLI", async () => {
  expect(features.editor).toBe(false);
  expect(features.automaticRelatedLinks).toBe(false);
  expect(publications).toEqual([]);
  expect(Object.fromEntries(modifiedTimes)).toEqual(updates);
  expect(editingAvailable()).toBe(false);
  fixture();
  expect(editingAvailable()).toBe(true);
  vi.stubEnv("NODE_ENV", "production");
  expect(editingAvailable()).toBe(false);
  vi.stubEnv("SITE_EDITOR_MODE", "enabled");
  expect(editingAvailable()).toBe(false);
  expect(() => saveDraft(new FormData())).toThrow(/unavailable/);
  expect(() => execFileSync(process.execPath, ["scripts/prepare-publication.ts", "--reviewed", "/unused"],
    { stdio: "pipe" })).toThrow(/Disabled until/);
  expect(readFileSync("content/publications.json", "utf8").trim()).toBe("[]");
  for (const name of maps) {
    const dates = (await sitemap(name).text()).match(/<lastmod>/g) ?? [];
    expect(dates).toHaveLength(Object.keys(updates).filter(path => listed(path) && mapFor(path) === name).length);
  }
  for (const [path, date] of [["/absent/", "2026-12-21T00:00:00.000Z"], ["/", "2026-12-21"]] as const) {
    expect(() => publicationTimes([], false, { [path]: date })).toThrow(/update date/);
  }
}, 15_000);

it("keeps all 189 documents and can compose a future edit for each public template", () => {
  expect(editorialPaths).toHaveLength(189);
  let pairs = 0;
  for (const path of editorialPaths) {
    const base = editorSource(path);
    const page = getPage(path);
    // Two archived Elementor titles were h2. The editor must see their
    // public heading after the semantic promotion, just like visitors.
    expect(base.h1, path).toBe(page ? page.h1 ?? page.heading : "Our partners");
    pairs += base.faq.length;
    const patch = edits(base, { ...base, title: "Review sample", description: "Local test copy",
      h1: "New sample heading", faq: [...base.faq, extra] });
    const record = publish(base, patch, now);
    if (!page) {
      const copy = replay(base, [record]);
      const graph = auxiliaryGraph(path, copy.h1!, copy.description, copy.faq, copy.modified);
      expect(graph["@graph"].some(n => n["@type"] === "FAQPage")).toBe(true);
      continue;
    }
    expect(editedPage(page, [])).toBe(page);
    const edited = editedPage(page, [record]);
    const $ = prepareDocument(edited);
    expect($("h1").length, path).toBe(1);
    expect($("h1").text(), path).toBe("New sample heading");
    expect(edited.openGraph["og:title"]).toEqual(["Review sample"]);
    expect(edited.openGraph["og:description"]).toEqual(["Local test copy"]);
    expect(edited.canonical).toBe(page.canonical);
    expect(edited.robots).toBe(page.robots);
    expect(visibleQuestions($), path).toEqual([...base.faq, extra]);
    expect(faqMatches($, [pageGraph(edited, visibleQuestions($))]), path).toBe(true);
    if (page.kind === "article") {
      const article = edited.schema.find(n => n["@type"] === "Article");
      expect(article?.headline).toBe("New sample heading");
      expect(article?.dateModified).toBe(now.toISOString());
      expect(article?.datePublished).toBe(page.schema.find(n => n["@type"] === "Article")?.datePublished);
    }
  }
  // Nine section overviews gained three questions each. Four redundant
  // variants of the same price question are now answered once.
  // The five city pages added on December 25, 2026 answer three questions each.
  // Five service pages gained four questions each on December 26, 2026.
  expect(pairs).toBe(1345 + 9 * 3 - 4 + 1 + 5 * 3 + 5 * 4);
}, 55_000);

it("keeps drafts private, rejects stale tabs and exports only minimal changes", async () => {
  fixture();
  const original = editorSource(service);
  const form = formFor(original);
  expect(() => saveDraft(form)).toThrow(/No text changed/);
  form.set("title", "Sample & preview");
  expect(saveDraft(form, now)).toBe(service);
  const draft = latestDraft(service)!;
  expect(draft.version).toBe(1);
  expect(() => saveDraft(form, now)).toThrow(/newer draft/);
  expect(reviewFile(service, "1")).toEqual({
    path: service, base: fingerprint(original), changes: { title: "Sample & preview" },
  });
  form.set("version", "1");
  form.set("description", "Testing metadata only.");
  expect(saveDraft(form, next)).toBe(service);
  expect(reviewFile(service, "1")).toBeUndefined();
  expect(latestDraft(service)?.version).toBe(2);
  expect(withStore(false, db => db.prepare("SELECT COUNT(*) AS n FROM editor_drafts").get()?.n)).toBe(2);
  expect(getPage(service)?.title).toBe(original.title);
  expect(await sitemap(mapFor(service)).text()).not.toContain(next.toISOString());
  const approved = prepareRecord(reviewFile(service, "2")!, next);
  expect(approved.modified).toBe(next.toISOString());
  expect(() => publicationTimes([approved], false)).toThrow(/post-launch/);
  expect(() => replay(original, [approved, approved])).toThrow();
  const updated = editedPage(getPage(service)!, [approved]);
  expect(visibleCopy(updated)).toMatchObject({ title: "Sample & preview", description: "Testing metadata only." });
  expect(prepareDocument(updated).html()).toBe(prepareDocument(getPage(service)!).html());
});

it("updates only the published URL and its map, using the latest publication, never the build clock", async () => {
  const change = (source: Revision, title: string, stamp: Date) =>
    publish(source, edits(source, { ...source, title }), stamp);
  const base = editorSource(service);
  const first = change(base, "Draft one", now);
  const second = change(replay(base, [first]), "Draft two", next);
  const dates = publicationTimes([first, second], true);
  const pageXml = await sitemap("page-sitemap.xml", dates).text();
  const index = await sitemap("sitemap_index.xml", dates).text();
  const $ = load(pageXml, { xml: true });
  expect($("url lastmod").length).toBe(1);
  expect($("url:has(lastmod) loc").text()).toBe("https://golden-handyman.com" + service);
  expect($("lastmod").text()).toBe(next.toISOString());
  expect(index).toContain("/page-sitemap.xml</loc><lastmod>" + next.toISOString());
  expect(index.match(/<lastmod>/g)).toHaveLength(1);
  expect(await sitemap("page-sitemap.xml", dates).text()).toBe(pageXml);
  expect(await sitemap("post-sitemap.xml", dates).text()).not.toContain("lastmod");
  const pages = ["/", "/partners/", blog, "/category/bathroom-repairs/"].map(path => change(editorSource(path), "Demo", now));
  const all = publicationTimes([...pages, second], true);
  for (const name of maps) expect(await sitemap(name, all).text()).toContain("<lastmod>");
  // A post list may carry an edit date, but it never enters the maps.
  expect((await sitemap("sitemap_index.xml", all).text()).match(/<lastmod>/g)).toHaveLength(2);
  expect(await sitemap("post-sitemap.xml", all).text()).not.toContain("/category/");
  expect(() => publicationTimes([{ ...first, modified: "invalid" }], true)).toThrow();
  expect(() => sitemap("page-sitemap.xml", new Map([[service, "<script/>"]]))).toThrow();
});

it("keeps FAQ links, updates the rendered answer and protects visible question order", () => {
  const original = getPage(service)!;
  const page = { ...original, body: '<h1>Original</h1><h2>Questions</h2><h3>Original?</h3><p>See <a href="/gallery/">the gallery</a>.</p>' };
  const base = visibleCopy(page);
  const make = (answer: string) => {
    const patch = edits(base, { ...base, faq: [{ question: "Edited?", answer }] });
    return prepareDocument(editedPage(page, [publish(base, patch, now)]));
  };
  expect(() => make("No link here.")).toThrow(/link labels/);
  const $ = make("See the gallery & examples.");
  expect($("a").attr("href")).toBe("/gallery/");
  expect(visibleQuestions($)).toEqual([{ question: "Edited?", answer: "See the gallery & examples." }]);
  expect($("p").html()).toContain("&amp;");
  const originalFaq = editorSource(service);
  const reviewed = { ...originalFaq, faq: originalFaq.faq.map((item, i) => i === 0 ? { ...item, question: "Edited question?" } : item) };
  const proposal = edits(originalFaq, reviewed);
  const modified = checkReview(service, proposal, now);
  expect(visibleCopy(editedPage(original, [modified])).faq).toEqual(reviewed.faq);
});

it("rejects hidden fields, non-public routes, malformed changes, unsafe plain text and stale review files", () => {
  const page = editorSource(service);
  const valid = edits(page, { ...page, title: "New sample title" });
  for (const changes of [
    {}, { canonical: "/wrong/" }, { title: "<script/>" }, { h1: "  " }, { description: "x".repeat(401) },
    { description: "https://example.invalid" }, { title: "sample@example.invalid" }, { faq: [{}] },
    { faq: [{ ...extra, position: 96 }] }, { faq: [{ ...extra, position: 0, question: "No punctuation" }] },
  ]) expect(() => applyReview(page, { ...valid, changes })).toThrow();
  expect(() => applyReview(page, { ...valid, modified: now.toISOString() })).toThrow();
  expect(() => applyReview(page, { ...valid, path: "/" })).toThrow();
  expect(() => publish(page, { ...valid, base: "changed" }, now)).toThrow();
  expect(() => editorSource("/admin/")).toThrow();
  expect(() => prepareRecord({ ...valid, path: "/search/" }, now)).toThrow();
  expect(() => edits(page, { ...page, faq: [] })).toThrow();
  expect(() => edits(page, { ...page, faq: [extra, ...page.faq, extra] })).toThrow();
});
