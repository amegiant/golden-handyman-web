import type { ReviewSummary } from "@/content/types";

// Only the aggregate is needed for the trust line. Do not expose the
// response, reviewer accounts or CRM credentials to client components.
export function publicSummary(raw: unknown): ReviewSummary | undefined {
  if (!raw || typeof raw !== "object") return;
  const { rating, count } = raw as Record<string, unknown>;
  if (typeof rating !== "number" || !Number.isFinite(rating) || rating < 1 || rating > 5 ||
      typeof count !== "number" || !Number.isSafeInteger(count) || count <= 0) return;
  return { rating, count, items: [] };
}

export async function reviewSummary(transport = fetch) {
  const base = process.env.CRM_BASE_URL;
  const token = process.env.CRM_SITE_TOKEN;
  if (!token || !base || process.env.CRM_PUBLIC_READS !== "enabled") return;
  const origin = URL.parse(base);
  if (!origin || origin.origin !== base || (origin.origin !== "https://crm.golden-handyman.com" &&
      !(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname)))) return;
  try {
    const response = await transport(origin.origin + "/api/v1/site/reviews", {
      headers: { Authorization: "Bearer " + token },
      redirect: "error", signal: AbortSignal.timeout(3000),
      next: { revalidate: 86_400, tags: ["public-reviews"] },
    });
    if (response.ok) return publicSummary(await response.json());
  } catch {
    // A missing summary must not hide existing public quotes or interrupt SSG.
    return;
  }
}
