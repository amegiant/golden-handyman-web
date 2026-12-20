import { expect, it, vi } from "vitest";
import { publicSummary, reviewSummary } from "./reviews";

it("exposes only a bounded aggregate and never invents a rating", () => {
  for (const raw of [null, {}, { rating: 6, count: 1 }, { rating: 4.5, count: 0 },
    { rating: 5, count: -1 }, { rating: NaN, count: 1 }]) expect(publicSummary(raw)).toBeUndefined();
  expect(publicSummary({ rating: 4, count: 2, reviews: [{ name: "fixture" }] }))
    .toEqual({ rating: 4, count: 2, items: [] });
});

it("does not contact CRM when public reads are disabled", async () => {
  vi.stubEnv("CRM_PUBLIC_READS", "");
  try {
    const transport = vi.fn();
    expect(await reviewSummary(transport)).toBeUndefined();
    expect(transport).not.toHaveBeenCalled();
  } finally { vi.unstubAllEnvs(); }
});
