import { modifiedTimes } from "@/content/publications";
import { sitemap } from "@/lib/sitemaps";
import { publishedEdits } from "@/server/page-edits";

export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const edited = [...await publishedEdits()].map(([path, { modified }]) => [path, modified] as const);
  return sitemap("sitemap_index.xml", new Map([...modifiedTimes, ...edited]));
}
