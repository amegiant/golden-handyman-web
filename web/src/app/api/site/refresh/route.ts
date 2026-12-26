import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { privateReply } from "@/server/admin/access";
import { bounded, siteConnection } from "@/server/site-api";
import { feedTags } from "@/server/feed-tags";
import { changedPages } from "@/server/page-edits";
import { mapFor } from "@/lib/sitemaps";
import { refreshPages } from "@/server/refresh-pages";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const expected = Buffer.from(process.env.SITE_REFRESH_SECRET ?? "");
  const provided = Buffer.from(request.headers.get("x-site-refresh") ?? "");
  if (process.env.SITE_ENV !== "production" || !siteConnection() || expected.length < 32 ||
      provided.length !== expected.length || !timingSafeEqual(provided, expected)) return privateReply(404);
  const query = new URL(request.url).searchParams;
  const feed = query.get("feed");
  if (query.size !== 1 || !feed || !Object.hasOwn(feedTags, feed)) return privateReply(400);
  // Some Node adapters provide a readable stream even for zero-length POSTs.
  if (request.body) {
    const empty = await bounded(new Response(request.body, { headers: request.headers }), 0).catch(() => undefined);
    if (!empty) return privateReply(400);
  }
  const name = feed as keyof typeof feedTags;
  if (name === "pages") {
    // start.ts asks twice a minute. Only a page whose edits changed is drawn again.
    const changed = await changedPages();
    if (changed.length) revalidateTag(feedTags.pages, { expire: 0 });
    for (const path of changed) revalidatePath(path);
    if (changed.length) for (const file of new Set(["sitemap_index.xml", ...changed.map(mapFor)])) revalidatePath("/" + file + "/");
    return privateReply(200, "OK");
  }
  revalidateTag(feedTags[name], { expire: 0 });
  for (const path of refreshPages(name)) revalidatePath(path);
  // The guide for AI assistants quotes the same prices.
  if (name === "service-prices") revalidatePath("/llms.txt");
  return privateReply(200, "OK");
}
