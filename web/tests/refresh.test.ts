import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { revalidatePath, revalidateTag } from "next/cache";
import { POST } from "@/app/api/site/refresh/route";
import { paths } from "@/content/pages";
import { feedTags } from "@/server/feed-tags";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
const proof = randomBytes(32).toString("hex");
const send = (query: string, secret = proof, body?: string) =>
  POST(new Request("https://example.invalid/api/site/refresh?" + query, {
    method: "POST", headers: { "x-site-refresh": secret }, body,
  }));

beforeEach(() => {
  vi.stubEnv("SITE_ENV", "production");
  vi.stubEnv("SITE_REFRESH_SECRET", proof);
  vi.stubEnv("CRM_BASE_URL", "https://crm.golden-handyman.com");
  vi.stubEnv("CRM_PUBLIC_READS", "enabled");
  vi.stubEnv("CRM_SITE_TOKEN", "unused-fixture");
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Unexpected network request"); }));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const examples: Record<string, (keyof typeof feedTags)[]> = {
  "/": ["reviews"],
  "/services/": ["reviews"],
  "/book-online/": ["prices"],
  "/gallery/": ["photos"],
  "/services/service-areas/": ["reviews", "jobs"],
  "/handyman-denver/": ["reviews", "jobs", "photos"],
  "/services/plumbing-fixtures/faucet-replacement/": ["reviews", "photos", "prices", "service-prices"],
  "/services/service-areas/centennial/deck-repair-painting-staining/": ["reviews", "jobs", "photos", "prices", "service-prices"],
  "/tv-mounting-in-the-denver-area/lg-tv-mounting/": ["reviews", "photos", "prices", "service-prices"],
  "/services/assembly-home-safety/": ["reviews"],
  "/about/": [],
  "/warranty/": [],
  "/privacy/": [],
  "/terms/": [],
  "/contact/": [],
};

it.each(Object.keys(feedTags).filter(feed => feed !== "pages") as (keyof typeof feedTags)[])("expires %s and its prerendered readers without fetching", async feed => {
  expect((await send("feed=" + feed)).status).toBe(200);
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith(feedTags[feed], { expire: 0 });
  const calls = vi.mocked(revalidatePath).mock.calls.map(([path]) => path);
  expect(calls.includes("/llms.txt")).toBe(feed === "service-prices");
  const refreshed = calls.filter(path => path !== "/llms.txt");
  expect(refreshed).toEqual(paths.filter(path => refreshed.includes(path)));
  for (const [path, feeds] of Object.entries(examples)) {
    expect(paths).toContain(path);
    expect(refreshed.includes(path), path).toBe(feeds.includes(feed));
  }
  expect(fetch).not.toHaveBeenCalled();
});

it("draws again only the pages whose published edits changed", async () => {
  const item = (path: string, version: string) => ({
    path, version, modified: "2026-12-26T09:00:00.000Z", title: "Edited", description: null, texts: [], faq: [], photos: [],
  });
  const answer = (...items: unknown[]) => vi.mocked(fetch).mockResolvedValueOnce(Response.json({ items }));
  const refreshed = async () => {
    vi.mocked(revalidatePath).mockClear();
    expect((await send("feed=pages")).status).toBe(200);
    return vi.mocked(revalidatePath).mock.calls.map(([path]) => path);
  };
  answer(item("/about/", "a1"), item("/contact/", "c1"));
  expect(await refreshed()).toEqual(["/about/", "/contact/", "/sitemap_index.xml/", "/page-sitemap.xml/"]);
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith("site-pages", { expire: 0 });
  answer(item("/about/", "a1"), item("/contact/", "c1"));
  expect(await refreshed()).toEqual([]);
  // The CRM does not answer: the edits stay on the site.
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect(await refreshed()).toEqual([]);
  answer(item("/contact/", "c2"));
  expect(await refreshed()).toEqual(["/contact/", "/about/", "/sitemap_index.xml/", "/page-sitemap.xml/"]);
});

it("leaves both caches alone on unauthorized and malformed requests", async () => {
  expect((await send("feed=jobs", "")).status).toBe(404);
  expect((await send("feed=jobs", "x".repeat(proof.length))).status).toBe(404);
  for (const query of ["feed=unknown", "feed=constructor", "feed=jobs&feed=jobs", "feed=jobs&path=/about/"]) {
    expect((await send(query)).status).toBe(400);
  }
  expect((await send("feed=jobs", proof, "x")).status).toBe(400);
  vi.stubEnv("SITE_ENV", "staging");
  expect((await send("feed=jobs")).status).toBe(404);
  vi.stubEnv("SITE_ENV", "production");
  vi.stubEnv("CRM_PUBLIC_READS", "off");
  expect((await send("feed=jobs")).status).toBe(404);
  expect(revalidatePath).not.toHaveBeenCalled();
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("accepts the zero-length POST stream supplied by Node adapters", async () => {
  expect((await send("feed=jobs", proof, "")).status).toBe(200);
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith(feedTags.jobs, { expire: 0 });
  expect(revalidatePath).toHaveBeenCalledWith("/handyman-denver/");
});
