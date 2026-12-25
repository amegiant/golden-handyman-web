import type { Comparison } from "./compare.ts";
import type { Check } from "./probe.ts";

export function summarize(pages: Comparison[]) {
  const counts: Record<string, number> = {};
  const media = { missing: 0, external: 0, changed: 0, withoutAlt: 0, widget: 0, posters: 0 };
  const faq = { exact: 0, revised: 0, typography: 0, consolidated: 0, split: 0, added: 0, unmatched: 0 };
  let priceChanges = 0;
  let profiles = 0;
  for (const page of pages) {
    for (const field of page.failures) counts[field] = (counts[field] ?? 0) + 1;
    if (!("images" in page)) continue;
    const { images, schema } = page;
    media.missing += images.missing.length;
    media.external += images.external.length;
    media.changed += images.changed.length;
    media.withoutAlt += images.withoutAlt;
    media.widget += images.widget;
    media.posters += images.posters;
    profiles += schema.profiles.length;
    if (page.priceChanges.length) priceChanges++;
    for (const key of ["exact", "revised", "typography", "consolidated", "split", "added"] as const) faq[key] += page.faq[key];
    faq.unmatched += page.faq.unmatched.length;
  }
  const failed = pages.filter(row => row.failures.length).length;
  return {
    total: pages.length, failed, passed: pages.length - failed, counts, media, profiles, faq, priceChanges,
    status: failed || !pages.length ? "BLOCKED" : "PASS",
  };
}

export function makeReport(pages: Comparison[], source: "live" | "inventory", checks: Check[] = []) {
  const summary = summarize(pages);
  if (checks.some(check => check.status !== "PASS")) summary.status = "BLOCKED";
  return { source, summary, pages, checks };
}
export type ParityReport = ReturnType<typeof makeReport>;

function escape(input: string) {
  return input.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function renderReport({ summary: s, pages, source, checks }: ParityReport) {
  const approvals = pages.flatMap(page => "priceChanges" in page && page.priceChanges.length
    ? ["<li><strong>" + escape(page.path) + "</strong> · " + page.priceChanges.map(escape).join(", ") + "</li>"] : []);
  const coverage = pages.flatMap(page => "warrantyChange" in page && page.warrantyChange
    ? ["<li>" + escape(page.path) + "</li>"] : []);
  const launch = checks.map(check =>
    '<li><strong class="' + (check.status === "PASS" ? "ok" : "bad") + '">' + check.status +
    " · " + escape(check.title) + "</strong><br>" + escape(check.detail) +
    (check.paths.length ? "<br>" + check.paths.map(escape).join(", ") : "") + "</li>").join("");
  const rows = pages.toSorted((a, b) => b.failures.length - a.failures.length).map(page => {
    const details = "images" in page;
    const words = details ? page.words.before + " → " + page.words.after : "—";
    const images = details ? page.images.missing.length + page.images.external.length : "—";
    const alt = details ? page.images.changed.length + page.images.withoutAlt : "—";
    return '<tr><th scope="row">' + escape(page.path) + "</th><td>" + page.oldStatus + " → " +
      page.status + "</td><td>" + words + "</td><td>" + images + "</td><td>" + alt +
      '</td><td class="' + (page.failures.length ? "bad" : "ok") + '">' +
      (page.failures.map(escape).join(", ") || "Pass") +
      (details && page.faq.unmatched.length ? "<br>Check source FAQ #" + page.faq.unmatched.join(", ") : "") + "</td></tr>";
  });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="robots" content="noindex"><title>SEO parity · ${s.status}</title>
<style>
body{font:16px/1.55 system-ui,sans-serif;color:#182220;background:#f7f8f5;max-width:1280px;margin:auto;padding:3vw}
h1{font-size:clamp(2rem,5vw,3.6rem);line-height:1.1;margin:.4em 0;letter-spacing:-.045em}
p{max-width:78ch} small{font-weight:700;letter-spacing:.07em} .scroll{overflow:auto}
table{border-collapse:collapse;background:#fff;width:100%;font-size:.9rem;font-variant-numeric:tabular-nums}
th,td{text-align:left;border-bottom:1px solid #d5ded8;padding:.8rem;min-width:5em}
tbody th{font-weight:500;min-width:13em;overflow-wrap:anywhere}thead{background:#162623;color:white}
td:nth-child(2),td:nth-child(3){white-space:nowrap}.bad{color:#942e15;font-weight:700}.ok{color:#066440}
</style></head><body><main>
<small>PUBLIC SITE · ${source === "live" ? "LIVE READ" : "A1 SNAPSHOT"}</small>
<h1>SEO parity · ${s.status}</h1>
<p><strong>${s.failed} of ${s.total} pages need attention.</strong> ${s.passed} passed the document checks.
The table compares HTTP status, metadata, heading order, word counts, structured data, links and image alternatives.</p>
<p>Missing image placements include ${s.media.missing} local and ${s.media.external} external images.
${s.media.changed} alternative texts changed and ${s.media.withoutAlt} images lack an alt attribute.</p>
<p>Separate privacy and markup differences include ${s.media.widget} removed review widget images,
${s.profiles} author profiles and ${s.media.posters} duplicate video posters with a checked fallback.
These counts do not certify visual equivalence or authorize publication.</p>
<p>FAQ audit of source entries found ${s.faq.exact} exact pairs, ${s.faq.revised} approved pricing changes, ${s.faq.typography} typographic differences,
${s.faq.consolidated} notices consolidated beside forms, ${s.faq.split} combined questions split into three,
and ${s.faq.unmatched} unmatched pairs. The current markup includes ${s.faq.added} additional pairs.
Only the approved pricing revision is applied before comparing JSON-LD, including answer text and order.</p>
${approvals.length ? '<h2>Approved pricing changes</h2><p>Billing by time was removed. Other findings on the same pages still block launch.</p><ul data-price-changes>' + approvals.join("") + "</ul>" : ""}
${coverage.length ? '<h2>Approved workmanship update</h2><p>General pages say up to 1 year. Service pages say 30 to 180 days, or up to 180 days in short descriptions. The original customer review describes a past job and stays verbatim.</p><ul data-warranty-changes>' + coverage.join("") + "</ul>" : ""}
${launch && "<h2>Launch checks</h2><ul>" + launch + "</ul>"}
<div class="scroll" role="region" aria-label="Page comparison" tabindex="0">
<table><thead><tr><th>Path</th><th>HTTP</th><th>Words</th><th>Missing images</th><th>Alt issues</th><th>Fields to review</th></tr></thead>
<tbody>${rows.join("\n")}</tbody></table></div></main></body></html>\n`;
}
