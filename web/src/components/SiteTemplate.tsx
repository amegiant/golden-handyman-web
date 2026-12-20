import { createElement, type ReactNode } from "react";
import type { AnyNode } from "domhandler";
import { load } from "cheerio";
import { pageGraph, serializeGraph } from "@/content/schema";
import { renderMarkdown } from "@/content/public-html";
import { isService, type SitePage } from "@/content/types";
import { ProjectPage } from "./ProjectPage";
import { Breadcrumbs, SocialTags } from "./PageSeo";
import { EstimateForm } from "./EstimateForm";
import { SourceReviews, Trust } from "./ContentBlocks";

type Props = { page: SitePage };

// Render just the ancestors of interactive regions as React elements. The
// sanitized public copy remains static HTML and works without hydration.
export function PageContent({ page }: Props) {
  const $ = load(renderMarkdown(page.body), null, false);
  $("br").before(" ");
  if (isService(page.kind) || page.kind === "city") {
    const actions = $("h1").first().parent().find(".gh-actions").first();
    if (actions.length) actions.after('<div class="slot-trust"></div>');
  }
  const slots = ".slot-estimate, .slot-reviews, .slot-trust";
  const parents = new Set($(slots).parents().toArray());
  function render(node: AnyNode, key: number): ReactNode {
    if (node.type === "text") return node.data;
    if (node.type !== "tag") return null;
    const el = $(node);
    if (el.hasClass("slot-estimate")) return <EstimateForm key={key} embedded options={page.options} />;
    if (el.hasClass("slot-reviews")) return <SourceReviews key={key} />;
    if (el.hasClass("slot-trust")) return <Trust key={key} />;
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

export function SiteTemplate({ page }: Props) {
  const project = isService(page.kind) || page.kind === "city";
  const source = <PageContent page={page} />;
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
