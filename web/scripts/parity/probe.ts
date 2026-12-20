import { setTimeout as pause } from "node:timers/promises";
import { business } from "../../src/config/business.ts";
import { mentionsTimeRate } from "../../src/lib/price-policy.ts";
import { blocks, directRedirect, files, guideValid, inspectPage, mapsValid, protection, robotsValid, type Block } from "./launch.ts";
import controls from "../performance/pages.json" with { type: "json" };
import { violations } from "../performance/limits.ts";

export type Check = {
  title: string; status: "PASS" | "FAIL" | "PENDING"; detail: string; paths: string[];
};
export type ResponseInfo = {
  status: number; html?: string; text: string; robots: string | null; location: string | null;
};
export type Expected = Partial<Record<Block, string[]>>;

export function expectations(raw: unknown, paths: string[]): Expected {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid public block checklist");
  for (const [key, value] of Object.entries(raw)) {
    if (!blocks.includes(key as Block) || !Array.isArray(value) || !value.length ||
        value.some(path => !paths.includes(path)) || value.length !== new Set(value).size) {
      throw new Error("Use only public page paths and nonempty lists of approved block locations");
    }
  }
  return raw as Expected;
}

// One reader per audit. Space every public GET, including slash and sitemap probes.
export function reader(origin: string, transport = fetch) {
  const external = !["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname);
  let next = 0;
  return async function read(path: string): Promise<ResponseInfo> {
    if (!/^\/[a-z0-9_./-]*$/.test(path) || path.includes("..") || path.includes("//")) throw new Error("Invalid path");
    while (performance.now() < next) await pause(Math.ceil(next - performance.now()));
    if (external) next = performance.now() + 1050;
    const result: ResponseInfo = { status: 0, text: "", location: null, robots: null };
    try {
      const response = await transport(origin + path, {
        redirect: "manual", method: "GET", credentials: "omit", signal: AbortSignal.timeout(30_000),
        headers: { "user-agent": "GoldenHandymanParity/2.0 (read-only SEO audit)" },
      });
      result.status = response.status;
      result.robots = response.headers.get("x-robots-tag");
      result.location = response.headers.get("location");
      if (result.status === 200) {
        result.text = await response.text();
        if (/^text\/html\b/i.test(response.headers.get("content-type") ?? "")) result.html = result.text;
      } else await response.body?.cancel();
    } catch { /* No response bodies, header values or errors in the published report. */ }
    return result;
  };
}

type PerfPage = { path: string; lcpMs: number; cls: number; inpMs: number; scriptGzipBytes: number; loadedTags: number; exceeded: string[] };

export function verifiedLab(data: { pages?: PerfPage[]; counters?: string } | undefined) {
  if (data?.counters !== "consented loopback fixtures" || data.pages?.length !== controls.length) return false;
  return controls.every(path => {
    const p = data.pages!.find(item => item.path === path);
    return p && p.loadedTags === 4 && !p.exceeded?.length &&
      !violations(p, ["lcpMs", "cls", "inpMs", "scriptGzipBytes"]).length;
  });
}

export function createProbe(origin: string, production: boolean, read: ReturnType<typeof reader>) {
  const pages = new Map<string, ReturnType<typeof inspectPage> & { ok: boolean }>();
  const record = (path: string, response: ResponseInfo) => {
    const result = inspectPage(path, response.html ?? "");
    if (!protection(response.robots, production)) result.issues.push("X-Robots-Tag");
    pages.set(path, { ...result, ok: response.status === 200 && !!response.html });
  };
  const finish = async (paths: string[], required: Expected, performance?: Parameters<typeof verifiedLab>[0]) => {
    const output: Check[] = [];
    const row = (title: string, detail: string, failed: string[], pending = false) => {
      output.push({ title, status: failed.length ? "FAIL" : pending ? "PENDING" : "PASS", detail, paths: failed });
    };
    record("/partners/", await read("/partners/"));
    const docs = new Map<string, string>();
    const documentsFailed = [];
    for (const path of files) {
      const result = await read(path);
      if (result.status !== 200 || !protection(result.robots, production)) documentsFailed.push(path);
      docs.set(path, result.text);
    }
    const failed = paths.filter(path => !pages.get(path)?.ok ||
      pages.get(path)!.issues.some(issue => issue !== "time-based pricing"));
    const prices = paths.filter(path => !pages.get(path)?.ok || pages.get(path)?.issues.includes("time-based pricing"));
    if (!docs.get("/llms.txt") || mentionsTimeRate(docs.get("/llms.txt")!)) prices.push("/llms.txt");
    row("A7 Public pricing", "Reviewed page copy, rates, FAQ, markup and llms.txt for prohibited time-based pricing.", prices);
    if (!mapsValid(docs, paths)) documentsFailed.push("/sitemap_index.xml");
    const robots = robotsValid(docs.get("/robots.txt") ?? "");
    if (!robots) documentsFailed.push("/robots.txt");
    row("3b.1 Indexing and public URLs", (production ? "Production requires indexable HTML" : "Preview requires an HTTP noindex header") +
      ". Checked metadata, structured data, robots and maps for " + paths.length + " pages.", [...new Set([...failed, ...documentsFailed])]);

    for (const key of blocks) {
      const count = paths.filter(path => pages.get(path)?.found.includes(key)).length;
      const expected = required[key];
      const missing = expected?.filter(path => !pages.get(path)?.found.includes(key)) ?? [];
      row("3b.2 Server HTML / " + key, count + " pages with this block in raw HTML. " +
        (expected ? expected.length + " expected locations checked." : "Supply approved example paths to certify coverage."),
      missing, !expected);
    }

    const bad = [];
    let variants = 0;
    for (const path of paths) {
      if (path === "/") continue;
      if (!path.endsWith("/")) { bad.push(path); continue; }
      const variant = path.slice(0, -1);
      const result = await read(variant);
      variants++;
      if (!directRedirect(result.status, result.location, origin, path) || !pages.get(path)?.ok) bad.push(variant);
    }
    const alias = await read("/sitemap.xml");
    if (!directRedirect(alias.status, alias.location, origin, "/sitemap_index.xml") ||
        documentsFailed.includes("/sitemap_index.xml")) bad.push("/sitemap.xml");
    row("3b.3 Single permanent redirect", variants + " alternative page URLs and the sitemap alias must return 301 directly to a 200.", bad);

    const immediate = paths.filter(path => pages.get(path)?.immediateTags);
    const lab = verifiedLab(performance);
    row("3b.4 Deferred analytics", "No immediate vendor scripts or preloads. " +
      (lab ? "All ten pages met lab budgets with consent and local counter fixtures. Recheck authorized vendors separately."
        : "A valid consented lab report is required."), immediate, !lab);
    const bots = robots ? [] : ["/robots.txt"];
    if (!guideValid(docs.get("/llms.txt") ?? "", paths)) bots.push("/llms.txt");
    row("3b.5 Search agents and llms.txt", "Checked six named agents, wildcard rules and the public guide on " + business.origin + ".", bots);
    for (const [name, fields] of [
      ["Local business and services", ["business", "service", "template", "invalid JSON-LD"]],
      ["Visible starting price and Offer", ["Offer"]],
      ["Internal breadcrumbs", ["breadcrumbs"]],
      ["Visible FAQ questions and answers", ["FAQ"]],
      ["Blog post headline and publication", ["article"]],
    ] as const) {
      const broken = paths.filter(path => pages.get(path)?.structured.some(value => fields.some(key => key === value)));
      row("3v.1 " + name, "Validated structured data against the server-rendered documents.", broken);
    }
    return output;
  };
  return { read, record, finish };
}
