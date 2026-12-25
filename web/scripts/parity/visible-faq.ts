import { createHash } from "node:crypto";
import { readFile, realpath, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import { load } from "cheerio";
import { compact, visibleQuestions } from "../../src/content/questions.ts";
import { site } from "../inventory/request.ts";
import { lightingPath, newAnswer, newHeading, oldAnswer, oldHeading } from "../pricing-change.ts";
import { faqMatches } from "./structured.ts";

const notice = "A request does not confirm a price or appointment.";

// These are the four complete notice fragments found in the original visible
// answers. No punctuation, wording or order changes are normalized otherwise.
function singleNotice(answer: string) {
  const fragments = [
    [" Submitting a request does not confirm a price or appointment.", ""],
    ["; sending a request alone does not confirm an appointment.", "."],
    ["A request starts the conversation; it does not confirm a price or an appointment, and Tim", "Tim"],
    [" Submitting the request does not confirm a price or appointment.", ""],
  ] as const;
  const matches = fragments.filter(([text]) => answer.includes(text));
  if (matches.length !== 1) return;
  const [text, replacement] = matches[0]!;
  if (answer.indexOf(text) !== answer.lastIndexOf(text)) return;
  return answer.replace(text, replacement);
}

function documentQuestions(html: string) {
  const $ = load(html);
  $("script,style,noscript,template").remove();
  $("br").before(" ");
  return visibleQuestions($);
}

// Independent diagnostic. A successful check never overrides a failing
// historical graph comparison. Report positions only, without raw copy.
export function visibleFaqReview(path: string, original: string, built: string) {
  const before = documentQuestions(original);
  const after = documentQuestions(built);
  const $ = load(built);
  const docs = $('script[type="application/ld+json"]').toArray().map(el => JSON.parse($(el).text()));
  const notes = $('form [type="submit"] + .confirmation-note').filter((_, el) =>
    !$(el).closest("[hidden],[aria-hidden=true],template").length && compact($(el).text()) === notice);
  const movedNotice: number[] = [];
  const pricing: number[] = [];
  const changed: number[] = [];
  let exact = 0;
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const left = before[i];
    const right = after[i];
    if (!left || !right) {
      changed.push(i + 1);
    } else if (left.question === right.question && left.answer === right.answer) {
      exact++;
    } else if (left.question === right.question && notes.length === 1 && singleNotice(left.answer) === right.answer) {
      movedNotice.push(i + 1);
    } else if (path === lightingPath && i === 8 && left.question === oldHeading && left.answer === oldAnswer &&
        right.question === newHeading && right.answer === newAnswer) {
      pricing.push(i + 1);
    } else {
      changed.push(i + 1);
    }
  }
  return {
    path, before: before.length, after: after.length, exact, movedNotice, pricing, changed,
    matchesSchema: faqMatches($, docs),
  };
}

if (import.meta.main) {
  const [source, destination] = process.argv.slice(2);
  const archive = await realpath(source || ".");
  const rel = relative(await realpath(".."), archive);
  if (!source || !destination || !(rel.startsWith(".." + sep) || isAbsolute(rel))) {
    throw new Error("Pass a private response directory outside the checkout and a new report filename");
  }
  const paths: string[] = JSON.parse(await readFile("content/paths.json", "utf8"))
    .filter((path: string) => path !== "/warranty/");
  if (new Set(paths).size !== 181 || paths.length !== 181) throw new Error("Review the source URL list first");
  const pages = [];
  for (const path of paths) {
    const url = site + path;
    if (new URL(url).origin !== site || new URL(url).pathname !== path || !path.endsWith("/")) {
      throw new Error("Expected only canonical page paths");
    }
    const key = createHash("sha256").update(url).digest("hex");
    const original = JSON.parse(await readFile(join(archive, key), "utf8"));
    if (original.finalUrl !== url || original.status !== 200 || original.finalStatus !== 200 || typeof original.body !== "string") {
      throw new Error("Review non-canonical response");
    }
    const file = path === "/" ? "index" : path.slice(1, -1);
    const html = await readFile(join(".next/server/app", file + ".html"), "utf8");
    if (load(html)('link[rel="canonical"]').attr("href") !== url) throw new Error("Unexpected built page");
    pages.push(visibleFaqReview(path, original.body, html));
  }
  const summary = {
    pages: pages.length,
    withFaq: pages.filter(p => p.before > 0).length,
    before: pages.reduce((sum, p) => sum + p.before, 0),
    after: pages.reduce((sum, p) => sum + p.after, 0),
    exact: pages.reduce((sum, p) => sum + p.exact, 0),
    movedNotice: pages.flatMap(p => p.movedNotice).length,
    pricing: pages.flatMap(p => p.pricing).length,
    changed: pages.flatMap(p => p.changed).length,
    schemaMismatches: pages.filter(p => !p.matchesSchema).length,
  };
  await writeFile(destination, JSON.stringify({ summary, pages }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log(summary);
  if (summary.changed || summary.schemaMismatches || !summary.before) process.exitCode = 1;
}
