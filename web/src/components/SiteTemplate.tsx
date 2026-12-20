import { createElement, type ReactNode } from "react";
import type { AnyNode } from "domhandler";
import { load } from "cheerio";
import { pageGraph, serializeGraph } from "@/content/schema";
import { renderMarkdown } from "@/content/public-html";
import { isService, type SitePage, type ReviewSummary } from "@/content/types";
import { ProjectPage } from "./ProjectPage";
import { Breadcrumbs, SocialTags } from "./PageSeo";
import { EstimateForm } from "./EstimateForm";
import { SourceReviews, Trust } from "./ContentBlocks";
import { optionsFor } from "@/lib/request-options";
import { reviewSummary } from "@/server/reviews";
import { prepareUsability } from "@/content/usability";
import { BookingLink, type BookingChoice } from "./RequestPaths";

type Props = { page: SitePage; reviews?: ReviewSummary; choice?: BookingChoice };

// Render just the ancestors of interactive regions as React elements. The
// sanitized public copy remains static HTML and works without hydration.
export function PageContent({ page, reviews, choice }: Props) {
  const $ = load(renderMarkdown(page.body), null, false);
  $("br").before(" ");
  prepareUsability($, page);
  const slots = ".slot-estimate, .slot-reviews, .slot-trust, .slot-booking-link";
  const parents = new Set($(slots).parents().toArray());
  function render(node: AnyNode, key: number): ReactNode {
    if (node.type === "text") return node.data;
    if (node.type !== "tag") return null;
    const el = $(node);
    if (el.hasClass("slot-estimate")) return <EstimateForm key={key} embedded options={optionsFor(page)} directory={page.kind === "booking"} />;
    if (el.hasClass("slot-reviews")) return <SourceReviews key={key} reviews={reviews} />;
    if (el.hasClass("slot-trust")) return <Trust key={key} reviews={reviews} />;
    if (el.hasClass("slot-booking-link")) return <BookingLink key={key} choice={choice} />;
    const { class: className, ...attrs } = node.attribs;
    const props = { ...attrs, className, key };
    if (parents.has(node)) return createElement(node.name, props, node.children.map(render));
    if (!node.children.length) return createElement(node.name, props);
    return createElement(node.name, {
      ...props, dangerouslySetInnerHTML: { __html: el.html() ?? "" },
    });
  }
  return <>{$.root().contents().toArray().map(render)}</>;
}

export async function SiteTemplate({ page, choice }: Props) {
  const project = isService(page.kind) || page.kind === "city";
  const reviews = project || ["home", "areas", "section", "directory"].includes(page.kind)
    ? await reviewSummary() : undefined;
  const source = <PageContent page={page} reviews={reviews} choice={choice} />;
  return (
    <div className="migrated" data-template={page.kind}>
      <SocialTags page={page} />
      <Breadcrumbs page={page} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeGraph(pageGraph(page)) }} />
      {page.css && <style dangerouslySetInnerHTML={{ __html: page.css }} />}
      {project ? <ProjectPage page={page}>{source}</ProjectPage> : source}
    </div>
  );
}
