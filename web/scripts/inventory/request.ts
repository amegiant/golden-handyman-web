import { internalUrl } from "./urls.ts";

export const site = "https://golden-handyman.com";
const userAgent = "GoldenHandymanInventory/1.0 (read-only SEO audit)";
const redirects = new Set([301, 302, 303, 307, 308]);

// One sequential reader for sitemaps, pages and every redirect hop. A shared
// cache avoids re-fetching redirect targets that already appeared in a map.
export function createReader(origin: string, transport = fetch) {
  let nextStart = 0;
  const cache = new Map<string, Awaited<ReturnType<typeof get>>>();

  async function get(url: string) {
    while (performance.now() < nextStart) await new Promise(resolve => setTimeout(resolve, Math.ceil(nextStart - performance.now())));
    nextStart = performance.now() + 1050;
    const response = await transport(url, {
      method: "GET",
      credentials: "omit",
      redirect: "manual",
      headers: { "user-agent": userAgent },
      signal: AbortSignal.timeout(30_000),
    });
    const type = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    const body = response.ok ? await response.text() : "";
    if (!response.ok) await response.body?.cancel();
    return { status: response.status, type, body, location: response.headers.get("location") };
  }

  return async function read(url: string) {
    const seen = new Set<string>();
    let current: string | null = url;
    let status = 0;
    while (current && !seen.has(current) && seen.size < 10) {
      if (internalUrl(current, origin, origin) !== current) break;
      seen.add(current);
      let response = cache.get(current);
      if (!response) {
        response = await get(current);
        cache.set(current, response);
      }
      status ||= response.status;
      if (!redirects.has(response.status)) {
        return { status, finalUrl: current, finalStatus: response.status, type: response.type, body: response.body };
      }
      current = internalUrl(response.location ?? "", current, origin);
    }
    return { status, finalUrl: null, finalStatus: null, type: undefined, body: "" };
  };
}
