import type { PublicReview, ReviewSummary } from "@/content/types";
import { isCity } from "@/content/service-areas";
import { mentionsTimeRate } from "@/lib/price-policy";
import { serviceFor } from "./local-work";
import { only, publicFeed, record } from "./site-api";

// Only previously approved and privacy-reviewed public copy is eligible.
// The checks below are defense in depth. Never infer consent from the text.
function publicReview(raw: unknown): PublicReview[] {
  if (!record(raw) || !only(raw, ["source", "approved", "privacyReviewed", "text", "city", "services"]) ||
      raw.source !== "GOOGLE" || raw.approved !== true || raw.privacyReviewed !== true ||
      (raw.city != null && !isCity(raw.city)) || typeof raw.text !== "string" ||
      !raw.text.trim() || raw.text.length > 1800 || !Array.isArray(raw.services)) return [];
  const normalized = raw.text.normalize("NFKC");
  if (mentionsTimeRate(normalized) || /[<>@\p{Cc}\p{Cf}]|https?:|www\.|\d{4,}|\d(?:[-+().\s]*\d){6}/iu.test(normalized) ||
      /\b(?:street|avenue|boulevard|road|drive|lane|apartment|apt\.?|unit|suite|p\.?o\.? box)\s*#?\s*\d/i.test(normalized) ||
      /\b\d+\s+(?:[a-z]+\s+){1,4}(?:st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|ct|court|ln|lane|way|pl|place)\b/i.test(normalized) ||
      /\b(?:my name is|i am called|signed by|mrs?\.|ms\.)\s/iu.test(normalized) ||
      /\b\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+\b/u.test(normalized.replaceAll("Tim Golden Hands", ""))) return [];
  const city = isCity(raw.city) ? raw.city : undefined;
  const services = [...new Set(raw.services.slice(0, 30))].filter((path): path is string => !!serviceFor(path, city));
  return [{ text: raw.text, city, services }];
}

export function publicSummary(raw: unknown): ReviewSummary | undefined {
  if (!record(raw)) return;
  const { rating, count } = raw;
  if (typeof rating !== "number" || !Number.isFinite(rating) || rating < 1 || rating > 5 ||
      typeof count !== "number" || !Number.isSafeInteger(count) || count <= 0) return;
  const byText = new Map<string, PublicReview>();
  if (Array.isArray(raw.items)) {
    for (const item of raw.items.slice(0, 100).flatMap(publicReview)) {
      if (!byText.has(item.text)) byText.set(item.text, item);
    }
  }
  return { rating, count, items: [...byText.values()].slice(0, count) };
}

export async function reviewSummary(transport = fetch, city?: string) {
  if (city !== undefined && !isCity(city)) return;
  return publicSummary(await publicFeed("reviews", city, transport));
}
