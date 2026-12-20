import { readFileSync } from "node:fs";
import { join } from "node:path";
import { files, guideValid, inspectPage, mapsValid, protection, robotsValid } from "./launch.ts";

export function verifyBuild(root: string, paths: string[], production: boolean) {
  const directory = join(root, "server/app");
  const read = (file: string) => readFileSync(join(directory, file), "utf8");
  const manifest = JSON.parse(readFileSync(join(root, "routes-manifest.json"), "utf8"));
  const failures: string[] = [];
  for (const path of paths) {
    const stem = path === "/" ? "index" : path.slice(1, -1);
    const document = inspectPage(path, read(stem + ".html"));
    document.issues.push(...document.structured);
    const meta = JSON.parse(read(stem + ".meta"));
    const headers: string[] = [];
    for (const row of manifest.headers) {
      if (!new RegExp(row.regex).test(path)) continue;
      for (const { key, value } of row.headers) if (key.toLowerCase() === "x-robots-tag") headers.push(value);
    }
    for (const [key, value] of Object.entries(meta.headers ?? {})) {
      if (key.toLowerCase() === "x-robots-tag") headers.push(String(value));
    }
    if (!protection(headers.join(","), production)) document.issues.push("X-Robots-Tag");
    if (document.immediateTags) document.issues.push("early tracking");
    if (document.issues.length) failures.push(path + " " + document.issues.join(", "));
  }
  if (manifest.redirects.some((rule: { statusCode: number }) => rule.statusCode !== 301)) failures.push("redirect status");
  const docs = new Map(files.map(path => [path, read(path.slice(1) + ".body")]));
  if (!mapsValid(docs, paths)) failures.push("sitemaps");
  if (!robotsValid(docs.get("/robots.txt")!)) failures.push("robots");
  if (!guideValid(docs.get("/llms.txt")!, paths)) failures.push("llms");
  if (failures.length) throw new Error("SEO build checks failed for " + failures.length + " items. " + failures.slice(0, 5).join(" | "));
  console.log("SEO build checks passed", production ? "production" : "staging", paths.length, "pages");
}

if (import.meta.main) {
  const paths: string[] = JSON.parse(readFileSync("content/paths.json", "utf8"));
  verifyBuild(".next", [...paths, "/partners/"], process.env.SITE_ENV === "production");
}
