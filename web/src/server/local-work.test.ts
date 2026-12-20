import { afterEach, expect, it, vi } from "vitest";
import { load } from "cheerio";
import { getPage, paths } from "@/content/pages";
import { cities, isCity, nearby, regions } from "@/content/service-areas";
import { isService } from "@/content/types";
import { isAreaPage, localWork, publicWork, serviceFor } from "./local-work";
import { bounded, siteConnection } from "./site-api";
import { publicSummary, reviewSummary } from "./reviews";

const denver = getPage("/handyman-denver/")!;
const service = "/services/drywall-repair/";
const work = { path: service, completed: true, month: "2025-03" };
const row = { city: "Denver", jobs: [work, work, work], popular: [service], zips: ["80202"] };
const item = { source: "GOOGLE", approved: true, privacyReviewed: true, city: "Denver", services: [service], text: "Fixture text only." };
const at = Date.parse("2025-04-01T01:00:00Z"); // Still March in Denver.

afterEach(() => vi.unstubAllEnvs());

it("maps the 46 original URLs to the same 35 city names and six regions as the public directory", () => {
  const pages = paths.map(path => getPage(path)!);
  const coverage = pages.filter(isAreaPage);
  expect(coverage).toHaveLength(46);
  expect(coverage.filter(p => p.kind === "city-service")).toHaveLength(10);
  expect(coverage.filter(p => p.kind === "areas")).toHaveLength(1);
  expect(cities).toHaveLength(35);
  expect(coverage.filter(p => p.kind === "city").map(p => p.city).sort()).toEqual([...cities].sort());
  const $ = load(getPage("/services/service-areas/")!.body);
  const source = Object.fromEntries($(".gh-area-group").toArray().map(el =>
    [$(el).find("h3").text(), $(el).find("a").toArray().map(a => $(a).text())]));
  expect(source).toEqual(regions);
  for (const [city, names] of Object.entries(nearby)) {
    expect(names.length).toBeGreaterThanOrEqual(2);
    expect(names.length).toBeLessThanOrEqual(3);
    expect(names.every(isCity)).toBe(true);
    expect(new Set([city, ...names]).size).toBe(names.length + 1);
  }
  for (const page of pages) expect(!!serviceFor(page.path), page.path).toBe(isService(page.kind));
});

it("scopes every job to its city, local month and real service page, preserving only allowed fields", () => {
  expect(publicWork(row, "Aurora", at)).toBeUndefined();
  expect(publicWork(row, undefined, at)).toBeUndefined();
  expect(publicWork({ ...row, address: "private" }, "Denver", at)).toBeUndefined();
  const jobs = [work, { ...work, month: "2025-02" }, { ...work, month: "2025-01" },
    { ...work, month: "2025-04" }, { ...work, month: "2024-13" }, { ...work, month: "2025-02-01" },
    { ...work, name: "private" }, { ...work, path: "/services/service-areas/centennial/drywall-repair/" },
    { ...work, path: "/about/" }, { ...work, path: "https://example.invalid/" }, { ...work, completed: false }];
  const value = publicWork({ ...row, jobs: jobs.reverse(), popular: [service, service, "/contact/"],
    zips: ["80202", "80012-0000", "00000", "80202", "123 Main", "80012", 80013] }, "Denver", at)!;
  expect(value.jobs.map(entry => entry.month)).toEqual(["2025-03", "2025-02", "2025-01"]);
  expect(value.jobs[0]).toEqual({ href: service, label: "Drywall Repair", month: "2025-03" });
  expect(value.zips).toEqual(["80012", "80202"]);
  expect(value.popular).toEqual([{ href: service, label: "Drywall Repair" }]);
  expect(JSON.stringify(value)).not.toMatch(/private|example|Main/);
});

it("requires three completed jobs and limits the recent list to six", () => {
  for (const n of [0, 1, 2, 3, 5, 6, 10]) {
    const value = publicWork({ city: "Denver", jobs: Array(n).fill(work) }, "Denver", at);
    if (n < 3) expect(value).toBeUndefined();
    else expect(value?.jobs).toHaveLength(Math.min(6, n));
  }
  expect(publicWork({ ...row, city: null }, undefined, at)?.jobs).toHaveLength(3);
});

it("rejects unreviewed copy, unknown cities and identifying data even in approved records", () => {
  const unsafe = [{ name: "private" }, { source: "other" }, { approved: false }, { privacyReviewed: false },
    { city: "Unknown city" }, { services: null }, ...[
      "test@example.invalid", "123 Test Street", "Fixture Person", "000-000-0000", "www.example.invalid",
      "<a>unsafe</a>", "Suite 012", "My name is Example", "80202", "unexpected\u202e", "",
    ].map(text => ({ text }))];
  const summary = publicSummary({ rating: 4, count: 90,
    items: [...unsafe.map(fields => ({ ...item, ...fields })), item, item,
      { ...item, city: null, text: "General fixture.", services: ["not a service"] }] });
  expect(summary?.items).toEqual([
    { text: item.text, city: "Denver", services: [service] },
    { text: "General fixture.", services: [] },
  ]);
});

function fixtures() {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_ENV", "staging");
  vi.stubEnv("CRM_PUBLIC_READS", "fixture");
  vi.stubEnv("CRM_BASE_URL", "http://127.0.0.1:43210");
  vi.stubEnv("CRM_SITE_TOKEN", "");
}

it("does not send site credentials to a development adapter or enable it in a production process", async () => {
  fixtures();
  const transport = vi.fn(async (request: URL | string | Request, init?: RequestInit) => {
    const url = String(request);
    expect(init?.redirect).toBe("error");
    expect(new Headers(init?.headers).has("authorization")).toBe(false);
    expect(url).toBe("http://127.0.0.1:43210/api/v1/site/jobs?city=Greenwood+Village");
    return Response.json({ ...row, city: "Greenwood Village" });
  });
  const local = getPage("/services/service-areas/greenwood-village/")!;
  expect((await localWork(local, transport))?.jobs).toHaveLength(3);
  expect(await localWork(getPage(service)!, transport)).toBeUndefined();
  expect(transport).toHaveBeenCalledTimes(1);
  vi.stubEnv("SITE_ENV", "production");
  expect(siteConnection()).toBeUndefined();
  fixtures();
  vi.stubEnv("NODE_ENV", "production");
  expect(siteConnection()).toBeUndefined();
  fixtures();
  vi.stubEnv("CRM_BASE_URL", "https://example.invalid");
  expect(siteConnection()).toBeUndefined();
  vi.stubEnv("CRM_PUBLIC_READS", "off");
  expect(await localWork(denver, transport)).toBeUndefined();
  expect(transport).toHaveBeenCalledTimes(1);
});

it("keeps rendering without upstream data on errors, bad JSON or an oversized response", async () => {
  fixtures();
  for (const transport of [
    async () => { throw new Error("unavailable"); },
    async () => Response.json(row, { status: 503 }),
    async () => new Response("broken"),
    async () => new Response(" ".repeat(270_000) + JSON.stringify(row)),
  ]) {
    expect(await localWork(denver, transport)).toBeUndefined();
    expect(await reviewSummary(transport)).toBeUndefined();
  }
  expect(await bounded(new Response("abc", { headers: { "content-length": "500" } }), 4)).toBeUndefined();
});
