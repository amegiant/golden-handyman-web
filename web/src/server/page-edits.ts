import { getPage } from "@/content/pages";
import { pageEdits, withEdits, type PageEdits } from "@/content/page-edits";
import { bounded, publicFeed, record, siteConnection } from "./site-api";

function editsByPage(raw: unknown) {
  const edits = new Map<string, PageEdits>();
  if (!record(raw) || !Array.isArray(raw.items)) return edits;
  for (const item of raw.items.slice(0, 500)) {
    const parsed = pageEdits(item);
    if (!parsed) continue;
    const { path, ...page } = parsed;
    edits.set(path, page);
  }
  return edits;
}

export async function publishedEdits(transport = fetch) {
  return editsByPage(await publicFeed("pages", undefined, transport));
}

/** The page as visitors see it: the file here with the owner's published changes. */
export async function livePage(path: string) {
  const page = getPage(path);
  return page && withEdits(page, (await publishedEdits()).get(path));
}

async function privateRead(route: string, transport: typeof fetch, max: number): Promise<unknown> {
  const connection = siteConnection();
  if (!connection) return;
  try {
    const response = await transport(new URL("/api/v1/site/" + route, connection.base), {
      headers: connection.headers, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    const bytes = await bounded(response, max);
    if (bytes) return JSON.parse(bytes.toString("utf8"));
  } catch {
    // The caller answers with a missing page or photo.
  }
}

/** An unpublished version, only for the key that the CRM gave to its owner. */
export async function draftPage(path: string, key: string, transport = fetch) {
  const page = getPage(path);
  if (!page || !/^[A-Za-z0-9_-]{43}$/.test(key)) return;
  const raw = await privateRead("page-preview?" + new URLSearchParams({ path, key }), transport, 256 * 1024);
  const edits = pageEdits(record(raw) ? raw.page : undefined);
  if (edits?.path === path) return withEdits(page, edits);
}

// A photo never changes under its id. Keep the last few, so visitors do not
// make the CRM read them again.
const photos = new Map<string, Buffer>();

export async function editedPhotoBytes(id: string, transport = fetch) {
  if (!/^[a-f0-9]{64}$/.test(id)) return;
  const kept = photos.get(id);
  if (kept) return kept;
  const raw = await privateRead("page-photos/" + id, transport, 1024 * 1024);
  if (!record(raw) || typeof raw.webp !== "string") return;
  const bytes = Buffer.from(raw.webp, "base64");
  if (photos.size >= 40) photos.delete(photos.keys().next().value!);
  photos.set(id, bytes);
  return bytes;
}

// What this process last showed. A new process has not told its page cache
// about any edit yet, so its first check refreshes every edited page.
let shown = new Map<string, string>();

export async function changedPages(transport = fetch) {
  const raw = await privateRead("pages", transport, 1024 * 1024);
  // A failed read says nothing about the pages, so they stay as they are.
  if (!record(raw) || !Array.isArray(raw.items)) return [];
  const current = new Map([...editsByPage(raw)].map(([path, { version }]) => [path, version]));
  const changed = [...new Set([...current.keys(), ...shown.keys()])].filter(path => current.get(path) !== shown.get(path));
  shown = current;
  return changed;
}
