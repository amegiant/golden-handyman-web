import { feedTags } from "./feed-tags";

const liveOrigin = "https://crm.golden-handyman.com";
const limit = 256 * 1024;

// Only known server endpoints can be read. The local development adapter
// is keyless and limited to IPv4 loopback. Never send a real token to it.
export function siteConnection() {
  const mode = process.env.CRM_PUBLIC_READS;
  const base = process.env.CRM_BASE_URL;
  if (!base) return;
  if (mode === "fixture" && process.env.NODE_ENV === "development" && process.env.SITE_ENV !== "production" &&
      !process.env.CRM_SITE_TOKEN && /^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(base) && URL.canParse(base)) {
    return { base, headers: new Headers(), fixture: true };
  }
  if (mode !== "enabled" || !process.env.CRM_SITE_TOKEN || base !== liveOrigin) return;
  return {
    base, headers: new Headers({ Authorization: "Bearer " + process.env.CRM_SITE_TOKEN }), fixture: false,
  };
}

export function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export const only = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).every(key => keys.includes(key));

export async function bounded(response: Response, max: number) {
  if (!response.ok || !response.body || Number(response.headers.get("content-length")) > max) {
    await response.body?.cancel();
    return;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function publicFeed(route: "jobs" | "reviews" | "service-prices" | "pages", city?: string, transport = fetch): Promise<unknown> {
  const connection = siteConnection();
  if (!connection) return;
  const url = new URL("/api/v1/site/" + route, connection.base);
  if (city) url.searchParams.set("city", city);
  try {
    const response = await transport(url, {
      headers: connection.headers, redirect: "error", signal: AbortSignal.timeout(3000),
      ...(connection.fixture ? { cache: "no-store" } : {
        cache: "force-cache", next: {
          // The CRM does not call the site, so a changed price waits for this time only.
          revalidate: route === "reviews" ? 86_400 : route === "service-prices" || route === "pages" ? 300 : 3600,
          tags: [feedTags[route]],
        },
      }),
    });
    const bytes = await bounded(response, route === "pages" ? 4 * limit : limit);
    if (bytes) return JSON.parse(bytes.toString("utf8"));
  } catch {
    // A failed optional read must never interrupt the original page.
  }
}
