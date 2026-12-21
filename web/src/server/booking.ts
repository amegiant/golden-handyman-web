import { feedTags } from "./feed-tags";
import { getPage } from "@/content/pages";
import { isService } from "@/content/types";
import type { Offer } from "@/lib/booking";
import { availableSlots, approvedPrices } from "./availability";
import { mode } from "./leads/runtime";
import { siteConnection } from "./site-api";

export async function offers(path: string, purpose: "page" | "picker" | "submit" = "page", transport = fetch, now = Date.now): Promise<Offer[]> {
  const connection = siteConnection();
  if (!connection || (!connection.fixture && mode() !== "ready")) return [];
  const { base, headers: requestHeaders, fixture } = connection;
  async function read(part: string) {
    // Reuse approved price data for page loads. Read the current calendar
    // whenever the picker opens, and recheck both feeds at submission.
    const fresh = purpose === "submit" || (purpose === "picker" && part.startsWith("availability?"));
    const headers = new Headers(requestHeaders);
    if (fresh) headers.set("Cache-Control", "no-cache");
    const response = await transport(base + "/api/v1/site/" + part, {
      headers, redirect: "error", signal: AbortSignal.timeout(3000),
      ...(fresh || fixture ? { cache: "no-store" } : { next: { revalidate: 300, tags: [feedTags.prices] } }),
    });
    if (!response.ok) throw new Error("Booking unavailable");
    return response.json();
  }

  return readOffers(path, read, now);
}

export async function readOffers(path: string, read: (key: string) => Promise<unknown>, now = Date.now): Promise<Offer[]> {
  const directory = path === "/book-online/";
  const page = getPage(path);
  if (!page || (!directory && !isService(page.kind))) return [];
  try {
    const prices = approvedPrices(await read("prices")).filter(item => {
      if (!directory) return item.path === path;
      const service = getPage(item.path);
      return service && isService(service.kind);
    });
    if (!prices.length) return [];
    const slots = availableSlots(await read("availability?days=14"), now());
    if (!slots.length) return [];
    return prices.map(price => ({ ...price, slots }));
  } catch {
    return [];
  }
}
