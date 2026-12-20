import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveInventory } from "../scripts/inventory.ts";
import { crawl } from "../scripts/inventory/crawl.ts";
import { renderReport, summarize } from "../scripts/inventory/report.ts";
import { createReader } from "../scripts/inventory/request.ts";
import { internalUrl } from "../scripts/inventory/urls.ts";
import { fixture } from "./fixtures/inventory.ts";

const origin = "https://example.test";
const home = origin + "/";
const readFixture = async (url: string) => {
  const { pathname } = new URL(url);
  const { status, body, location } = fixture(pathname);
  return new Response(body, {
    status,
    headers: {
      "content-type": pathname.endsWith(".xml") ? "text/xml" : "text/html; charset=UTF-8",
      ...(location && { location }),
    },
  });
};

afterEach(() => vi.useRealTimers());

describe("public GET policy", () => {
  it.each([
    "mailto:test", "javascript:void(0)", "https://user@example.test/", "//other.test/",
    "/wp-admin/", "/%77p-admin/", "/wp-login.php", "/wp-json/users/", "/xmlrpc.php",
    "/?action=logout", "/?preview=true", "/wp-content/uploads/file.png", "/a/%2e%2e/wp-admin/",
    "/?s=private", "#top", "/cart/", "/%252f", "data:text/html,example",
  ])("does not visit %s", value => {
    expect(internalUrl(value, home, origin)).toBeNull();
  });

  it("deduplicates anchors and tracking links, retaining slashes and public post IDs", () => {
    expect(internalUrl("../dir/?utm_source=test#part", home + "a/", origin)).toBe(home + "dir/");
    expect(internalUrl("/?p=45", home, origin)).toBe(home + "?p=45");
    expect(internalUrl("/dir", home, origin)).toBe(home + "dir");
  });

  it("spaces all GETs by at least a second, including redirects, and reuses cached results", async () => {
    vi.useFakeTimers();
    const times: number[] = [];
    const read = createReader(origin, async (request, options) => {
      times.push(performance.now());
      expect(options).toMatchObject({ method: "GET", credentials: "omit", redirect: "manual" });
      expect(new Headers(options?.headers).get("user-agent")).toMatch(/^GoldenHandymanInventory\//);
      return readFixture(String(request));
    });
    await read(home + "sitemap_index.xml");
    const redirect = read(home + "old/");
    await vi.runAllTimersAsync();
    expect(await redirect).toMatchObject({ status: 301, finalUrl: home + "services/sample/", finalStatus: 200 });
    await read(home + "services/sample/");
    expect(times.length).toBe(3);
    times.slice(1).forEach((t, i) => expect(t - times[i]!).toBeGreaterThanOrEqual(1000));
  });

  it.each(["/wp-admin/", "//other.test/", "/", "/?action=logout"])("stops unsafe or cyclic redirects to %s", async location => {
    const get = vi.fn(async () => new Response(null, { status: 302, headers: { location } }));
    const result = await createReader(origin, get)(home);
    expect(result).toMatchObject({ status: 302, finalUrl: null, finalStatus: null });
    expect(get).toHaveBeenCalledTimes(1);
  });
});

it("crawls 181 sitemap URLs plus internal links twice and preserves the previous inventory", { timeout: 30_000 }, async () => {
  vi.useFakeTimers();
  async function run() {
    const inventory = crawl(origin, createReader(origin, url => readFixture(String(url))));
    await vi.runAllTimersAsync();
    return inventory;
  }
  const first = await run();
  const second = await run();
  expect(first.sitemaps).toHaveLength(4);
  expect(first.sitemapUrls).toHaveLength(181);
  expect(first.pages).toHaveLength(184);
  expect(summarize(first)).toEqual({
    successful: 181,
    distinctHtml: 182,
    duplicateTitles: [["Shared sample title", [home, home + "services/sample/"]]],
    missingH1: [home + "extra/"],
    invalidJsonLd: [],
    broken: [{ url: home + "missing/", status: 404, sources: [home] }],
  });
  expect(renderReport(first)).toContain("301 " + home + "old/ → " + home + "services/sample/");
  expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  expect(renderReport(second)).toBe(renderReport(first));

  const directory = await mkdtemp(join(tmpdir(), "inventory-test-"));
  const partial = { ...first, sitemapUrls: first.sitemapUrls.slice(1) };
  await expect(saveInventory(partial, directory)).rejects.toThrow("received 180");
  expect(await readdir(directory)).toEqual([]);
  await saveInventory(first, directory);
  await saveInventory(second, directory);
  const changed = { ...second, sitemaps: [] };
  await expect(saveInventory(changed, directory)).rejects.toThrow("differs");
  expect(await readFile(join(directory, "live.json"), "utf8")).toBe(JSON.stringify(first, null, 2) + "\n");
  expect(await readFile(join(directory, "report.md"), "utf8")).toBe(renderReport(first));
});
