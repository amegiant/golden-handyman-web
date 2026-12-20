import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, resolve, relative, isAbsolute } from "node:path";
import { createHash } from "node:crypto";
import type { Inventory } from "./inventory/crawl.ts";
import { preparePage, type ImportContext } from "./content/prepare.ts";
import { business } from "../src/config/business.ts";

// Never fetch live pages or write unreviewed content into the checkout.
const [source, destination] = process.argv.slice(2);
const outside = (p: string) => {
  const rel = relative(resolve(".."), resolve(p));
  return rel.startsWith("..") || isAbsolute(rel);
};
if (!source || !destination || !outside(source) || !outside(destination)) {
  throw new Error("Pass a private HTML capture directory and a new output directory outside this repository");
}

const inventory: Inventory = JSON.parse(await readFile("inventory/live.json", "utf8"));
const context: ImportContext = {
  assets: JSON.parse(await readFile("content/media.json", "utf8")),
  reviews: JSON.parse(await readFile("content/google-reviews.json", "utf8")),
  styles: new Map(),
  remote: new Map(),
};

const output = resolve(destination);
await mkdir(output, { mode: 0o700 });
const paths: string[] = [];
const save = (path: string, data: unknown) =>
  writeFile(join(output, path), JSON.stringify(data, null, 2) + "\n", { flag: "wx", mode: 0o600 });
for (const url of inventory.sitemapUrls) {
  const page = inventory.pages.find(item => item.url === url);
  if (!page?.content || page.finalStatus !== 200 || page.finalUrl !== url) {
    throw new Error("Review non-canonical sitemap response");
  }
  const filename = createHash("sha256").update(url).digest("hex");
  const file = JSON.parse(await readFile(join(source, filename), "utf8"));
  if (file.finalUrl !== url || file.finalStatus !== 200 || typeof file.body !== "string") {
    throw new Error("Invalid local capture");
  }
  const markdown = preparePage(url, file.body, page.content, context);
  const path = url.slice(business.origin.length);
  const folder = join(output, "pages", path);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "index.md"), markdown, { flag: "wx", mode: 0o600 });
  paths.push(path);
}
await save("paths.json", paths);
await save("styles.json", Object.fromEntries([...context.styles].filter(([, css]) => css.length)));
const references = Array.from(context.remote, ([url, entry]) => ({
  url, alt: entry.alt, pages: Array.from(entry.pages),
}));
await save("remote-references.json", references);
console.log("Review", paths.length, "pages and", references.length, "external references before publishing.");
