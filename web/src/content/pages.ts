import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { expandContacts } from "./public-html.ts";
import { pageKinds, type SitePage } from "./types.ts";
import { publications } from "./publications.ts";
import { editedPage } from "./edited-page.ts";

const knownPaths: string[] = JSON.parse(readFileSync(join(process.cwd(), "content/paths.json"), "utf8"));
const styleBank = JSON.parse(readFileSync(join(process.cwd(), "content/styles.json"), "utf8"));
const files = new Set(knownPaths);
const styles: Record<string, string> = styleBank;
export const paths = [...files];

export function parseDocument(value: string, path: string): SitePage {
  const [prefix, frontmatter, ...body] = value.replaceAll("\r\n", "\n").split("---\n");
  if (prefix || !frontmatter || !body.length) throw new Error("Missing page fields at " + path);
  const fields = JSON.parse(expandContacts(frontmatter));
  if (fields.path !== path || !pageKinds.includes(fields.kind) ||
      !fields.title || !fields.heading || !fields.description ||
      !Array.isArray(fields.schema) || !Array.isArray(fields.styles) || !Array.isArray(fields.images)) {
    throw new Error("Invalid front matter at " + path);
  }
  const css = fields.styles.map((key: string) => {
    // This common rule set ships once in the page stylesheet.
    if (key === "9009e8d50a71784a") return "";
    const rules = styles[key];
    if (!rules || /<|@import|url\s*\(|javascript:|https?:|image-set\s*\(/i.test(rules)) {
      throw new Error("Unrecognized style at " + path);
    }
    // The migrated rules name the old body font. The site now uses one typeface.
    return rules.replace(/Arial,(?:Helvetica,)?sans-serif/g, "var(--accent-font)");
  }).join("\n");
  return { ...fields, css, body: body.join("---\n").trim() };
}

export function getPage(path: string) {
  if (!files.has(path) || !/^\/(?:[a-z0-9-]+\/)*$/.test(path)) return;
  const file = join(process.cwd(), "content/pages", path, "index.md");
  return editedPage(parseDocument(readFileSync(file, "utf8"), path), publications);
}

export function pageMetadata(path: string): Metadata {
  const page = getPage(path);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    robots: page.robots,
    alternates: { canonical: page.canonical },
  };
}
