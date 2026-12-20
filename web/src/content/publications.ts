import data from "../../content/publications.json" with { type: "json" };
import paths from "../../content/paths.json" with { type: "json" };
import { features } from "../config/features.ts";
import { type Publication, utcStamp } from "./revisions.ts";

export const editorialPaths = [...paths, "/partners/"];
export const publications: Publication[] = data;

export function publicationTimes(entries: Publication[], enabled: boolean) {
  const result = new Map<string, string>();
  if (!enabled && entries.length) throw new Error("Publishing requires a reviewed post-launch decision");
  for (const item of entries) {
    if (!editorialPaths.includes(item.path) || !utcStamp(item.modified) ||
        (result.get(item.path) ?? "") >= item.modified) throw new Error("Invalid publication ledger");
    result.set(item.path, item.modified);
  }
  return result;
}

export const modifiedTimes = publicationTimes(publications, features.editor);
