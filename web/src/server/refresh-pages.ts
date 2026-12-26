import { getPage, paths } from "@/content/pages";
import { isService, readsPrices, readsReviews } from "@/content/types";
import type { feedTags } from "./feed-tags";
import { isAreaPage } from "./local-work";
import { photoScope } from "./photos/catalog";

type Feed = Exclude<keyof typeof feedTags, "pages">;
let consumers: Record<Feed, string[]> | undefined;

// The build has no CRM credentials. Before the first runtime render the page
// cache has path tags only, even when the template will read a tagged feed.
export function refreshPages(feed: Feed): readonly string[] {
  if (!consumers) {
    const index: Record<Feed, string[]> = { reviews: [], jobs: [], prices: [], photos: [], "service-prices": [] };
    for (const path of paths) {
      const page = getPage(path);
      if (!page) continue;
      if (readsReviews(page.kind)) index.reviews.push(path);
      if (isAreaPage(page)) index.jobs.push(path);
      if (readsPrices(page.kind)) index.prices.push(path);
      if (isService(page.kind)) index["service-prices"].push(path);
      // Section overviews use approved desk photos only. Their own save
      // handler invalidates the parent section together with the service.
      if (page.kind !== "section" && photoScope(page)) index.photos.push(path);
    }
    consumers = index;
  }
  return consumers[feed];
}
