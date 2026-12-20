import { getPage } from "@/content/pages";
import { isService } from "@/content/types";
import type { Offer } from "@/lib/booking";
import { availableSlots, approvedPrices } from "./availability";
import { mode } from "./leads/runtime";

export async function offers(path: string, fresh = false, transport = fetch, now = Date.now): Promise<Offer[]> {
  if (mode() !== "ready" || process.env.CRM_PUBLIC_READS !== "enabled" ||
      process.env.CRM_BASE_URL !== "https://crm.golden-handyman.com") return [];
  async function read(part: string) {
    const headers = new Headers({ Authorization: "Bearer " + process.env.CRM_SITE_TOKEN });
    if (fresh) headers.set("Cache-Control", "no-cache");
    const response = await transport(process.env.CRM_BASE_URL + "/api/v1/site/" + part, {
      headers, redirect: "error", signal: AbortSignal.timeout(3000),
      ...(fresh ? { cache: "no-store" } : { next: { revalidate: 300, tags: ["site-booking"] } }),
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
