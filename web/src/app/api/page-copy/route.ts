import { pageCopy, type PageCopy } from "@/content/page-copy";
import { getPage, paths } from "@/content/pages";
import { publishedEdits } from "@/server/page-edits";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
// The files never change while the server runs.
const copies = new Map<string, PageCopy>();
let directory: { path: string; kind: string; heading: string }[] | undefined;

// The CRM reads what is on a page from here. All of it is already public.
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path");
  if (path === null) {
    directory ??= paths.flatMap(item => {
      const page = getPage(item);
      return page ? [{ path: item, kind: page.kind, heading: page.heading }] : [];
    });
    return Response.json({ pages: directory }, { headers });
  }
  const page = getPage(path);
  if (!page) return Response.json({ error: "not_found" }, { status: 404, headers });
  const copy = copies.get(path) ?? pageCopy(page);
  copies.set(path, copy);
  const live = (await publishedEdits()).get(path)?.version ?? null;
  return Response.json({ ...copy, live }, { headers });
}
