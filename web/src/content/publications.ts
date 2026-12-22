import data from "../../content/publications.json" with { type: "json" };
import updates from "../../content/updates.json" with { type: "json" };
import paths from "../../content/paths.json" with { type: "json" };
import { features } from "../config/features.ts";
import { type Publication, utcStamp } from "./revisions.ts";

export const editorialPaths = [...paths, "/partners/"];
export const publications: Publication[] = data;

// Pages rewritten in the repository carry their date in updates.json.
// The private editor's ledger can only add a later one.
export function publicationTimes(entries: Publication[], enabled: boolean, rewritten: Record<string, string> = {}) {
  const result = new Map<string, string>();
  for (const [path, date] of Object.entries(rewritten)) {
    if (!editorialPaths.includes(path) || !utcStamp(date)) throw new Error("Invalid update date");
    result.set(path, date);
  }
  if (!enabled && entries.length) throw new Error("Publishing requires a reviewed post-launch decision");
  for (const item of entries) {
    if (!editorialPaths.includes(item.path) || !utcStamp(item.modified) ||
        (result.get(item.path) ?? "") >= item.modified) throw new Error("Invalid publication ledger");
    result.set(item.path, item.modified);
  }
  return result;
}

export const modifiedTimes = publicationTimes(publications, features.editor, updates);
