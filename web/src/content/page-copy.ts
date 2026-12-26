import { load } from "cheerio";
import { prepareDocument } from "./document.ts";
import { linkLabels, listBlocks, type CopyBlock } from "./page-edits.ts";
import { portfolio, team } from "./portfolio.ts";
import { compact, visibleQuestions } from "./questions.ts";
import { serviceBrief } from "./service-briefs.ts";
import { serviceLayout } from "./service-layout.ts";
import { usesServiceLayout, type Question, type SitePage } from "./types.ts";

export type PageCopy = {
  path: string;
  title: string;
  description: string;
  kind: string;
  heading: string;
  blocks: CopyBlock[];
  faq: Question[];
  photos: { src: string; alt: string }[];
};

function serviceBlocks(page: SitePage): CopyBlock[] {
  const layout = serviceLayout(prepareDocument(page), page);
  const brief = serviceBrief(page.path, page.edits);
  const plain = (section: string, tag: string, text: string) => ({ section, tag, text: compact(text), links: [] });
  return [
    plain(layout.h1, "h1", layout.h1),
    plain(layout.h1, "p", brief.intro),
    ...brief.included.map(text => plain("What’s included", "li", text)),
    ...(brief.estimate ? [plain("Request an estimate", "p", brief.estimate.prompt)] : []),
    ...(layout.tip ? [plain(layout.tip.title, "h2", layout.tip.title), plain(layout.tip.title, "p", layout.tip.text)] : []),
    ...(layout.job ? [plain(layout.job.title, "h2", layout.job.title),
      ...layout.job.steps.map(text => plain(layout.job!.title, "li", text))] : []),
    ...layout.questions.flatMap(({ question, html }) => {
      const $ = load("<p>" + html + "</p>", null, false);
      const section = "Frequently asked questions";
      return [plain(section, "h3", question),
        { ...plain(section, "p", $("p").text()), links: linkLabels($, $("p")) }];
    }),
    ...listBlocks(load(layout.notes, null, false), "More about this service"),
  ];
}

/** What the owner can change on a page, as the file in this repository has it. */
export function pageCopy(page: SitePage): PageCopy {
  const service = usesServiceLayout(page.kind);
  const seen = new Set<string>();
  const $ = prepareDocument(page);
  const blocks = page.kind === "gallery" ? [] : service ? serviceBlocks(page) : listBlocks($, page.heading);
  const listed = service || page.kind === "gallery" ? portfolio(page) : $("picture img, img").toArray().map(node => ({
    src: node.attribs.src ?? "", alt: node.attribs.alt ?? "",
  }));
  const photos = new Map((service && !listed.length ? [team] : listed)
    .filter(({ src }) => /^\/(?:wp-content|media)\/.+\.(?:webp|jpe?g|png|avif)$/i.test(src) &&
      !/spark|inline-|brand|logo|commons|official|commercial|illustration|award|badge/i.test(src.split("/").at(-1)!))
    .map(({ src, alt }) => [src, { src, alt }]));
  return {
    path: page.path, kind: page.kind, heading: page.heading, title: page.title, description: page.description,
    blocks: blocks.filter(({ text }) => text && !seen.has(text) && seen.add(text)),
    faq: visibleQuestions($), photos: [...photos.values()],
  };
}
