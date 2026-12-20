import { globSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { files, guideValid, inspectPage, mapsValid, protection, robotsValid } from "./launch.ts";

type Trace = { files: string[]; symlinks?: [number, string, number?][] };

export function verifyServerTraces(root: string) {
  const app = dirname(resolve(root));
  const entries = globSync(["*.nft.json", "server/**/*.nft.json"], { cwd: root });
  for (const name of entries) {
    const file = join(root, name);
    const output = JSON.parse(readFileSync(file, "utf8")) as Trace & { additionalRoots?: (Trace & { path: string })[] };
    const source = (base: string, filename: string) => {
      const path = relative(app, resolve(base, filename)).replaceAll("\\", "/");
      if (path.startsWith("node_modules/")) return;
      const privateFolder = /(?:^|\/)(?:inventory|reports|test-results|playwright-report|\.lighthouseci|\.git)(?:\/|$)/;
      const restricted = /(?:^|\/)\.env(?:\.|$)|\.(?:pem|key|db|sqlite)(?:-|$)/;
      if ((privateFolder.test(path) && !path.startsWith("scripts/inventory/")) ||
          restricted.test(path) || /^(?:docs|e2e|tests)\//.test(path)) {
        throw new Error("Private or development paths included in server trace");
      }
    };
    const check = (trace: Trace, base: string) => {
      for (const path of trace.files) source(base, path);
      for (const [, target, index] of trace.symlinks ?? []) {
        const root = index === undefined ? base : index === -1 ? dirname(file) :
          resolve(dirname(file), output.additionalRoots![index]!.path);
        source(root, target);
      }
    };
    check(output, dirname(file));
    for (const extra of output.additionalRoots ?? []) check(extra, resolve(dirname(file), extra.path));
  }
  console.log("Checked server traces for private files", entries.length);
}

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
  verifyServerTraces(".next");
  const paths: string[] = JSON.parse(readFileSync("content/paths.json", "utf8"));
  verifyBuild(".next", [...paths, "/partners/"], process.env.SITE_ENV === "production");
}
