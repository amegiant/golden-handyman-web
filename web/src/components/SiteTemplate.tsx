import { projectPictures } from "@/server/photos/feed";
import { placePictures } from "@/content/project-pictures";
import { getPage } from "@/content/pages";
import { laborPrice, pricePreview, type Offer } from "@/lib/booking";
import { offers } from "@/server/booking";
import { Fragment, createElement, type ReactNode } from "react";
import type { AnyNode } from "domhandler";
import type { CheerioAPI } from "cheerio";
import { pageGraph, serializeGraph } from "@/content/schema";
import { prepareDocument } from "@/content/document";
import { isService, readsPrices, readsReviews, type SitePage, type ReviewSummary } from "@/content/types";
import { ProjectPage } from "./ProjectPage";
import { Breadcrumbs, SocialTags } from "./PageSeo";
import { EstimateForm } from "./EstimateForm";
import { LocalProjects } from "./LocalWork";
import { isAreaPage, localWork, type LocalWork } from "@/server/local-work";
import { Reviews, SourceReviews, Trust } from "./ContentBlocks";
import { optionsFor } from "@/lib/request-options";
import { reviewSummary } from "@/server/reviews";
import { visibleQuestions } from "@/content/questions";
import { BookingLink, BookingPanel, BookingProvider } from "./RequestPaths";
import { LightEstimate } from "./LightEstimate";

type Props = { page: SitePage; reviews?: ReviewSummary; prices?: Offer[]; work?: LocalWork };

// Render just the ancestors of interactive regions as React elements. The
// sanitized public copy remains static HTML and works without hydration.
function PageContent({ page, reviews, prices, work, $ }: Props & { $: CheerioAPI }) {
  const slots = ".slot-local-projects, .slot-estimate, .slot-reviews, .slot-trust, .slot-booking-link, .slot-light-estimate";
  const parents = new Set($(slots).parents().toArray());
  function render(node: AnyNode, key: number): ReactNode {
    if (node.type === "text") return node.data;
    if (node.type !== "tag") return null;
    const el = $(node);
    if (el.hasClass("slot-light-estimate")) return <LightEstimate key={key} />;
    if (el.hasClass("slot-local-projects")) return (
      <div className="gh-shell local-story" key={key}>
        <LocalProjects page={page} work={work} />
        <Reviews page={page} reviews={reviews} />
      </div>
    );
    if (el.hasClass("slot-estimate")) return (
      <Fragment key={key}>
        {isService(page.kind) && <div className="enhance" data-window-root><BookingPanel /></div>}
        {page.kind === "booking" && !!prices?.length && (
          <nav className="booking-directory" aria-label="Pick a time">
            <strong>Pick a time</strong>
            {prices.map(({ path, laborCents }) => (
              <a key={path} href={path + "#pick-a-time"}>{getPage(path)?.heading} · from {laborPrice(laborCents)}, labor</a>
            ))}
          </nav>
        )}
        <EstimateForm embedded options={optionsFor(page)} directory={page.kind === "booking"} />
      </Fragment>
    );
    if (el.hasClass("slot-reviews")) return <SourceReviews key={key} reviews={reviews} />;
    if (el.hasClass("slot-trust")) return <Trust key={key} reviews={reviews} />;
    if (el.hasClass("slot-booking-link")) return <div className="enhance" data-price-root key={key}><BookingLink /></div>;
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

export async function SiteTemplate({ page }: Props) {
  const project = isService(page.kind) || page.kind === "city";
  const service = isService(page.kind);
  const [reviews, work, prices, pictures] = await Promise.all([
    readsReviews(page.kind) ? reviewSummary(fetch, page.city) : undefined,
    localWork(page),
    readsPrices(page.kind) ? offers(page.path) : [],
    projectPictures(page),
  ]);
  const $ = prepareDocument(page);
  placePictures($, page, pictures);
  const hasReviews = reviews?.items.some(item => !page.city || !item.city || item.city === page.city);
  if (work || ((isAreaPage(page) || service) && hasReviews)) {
    const site = $(".gh-site").first();
    const view = site.children(".gh-view").first();
    const first = (view.length ? view : site).children().first();
    const intro = first.next(".gh-city-local");
    (intro.length ? intro : first).after('<div class="slot-local-projects"></div>');
  }
  const source = <PageContent $={$} page={page} reviews={reviews} prices={prices} work={work} />;
  const serviceId = page.schema.find(n => n["@type"] === "Service")?.["@id"];
  const initial = service ? pricePreview(prices[0]) : undefined;
  const crumbs = <Breadcrumbs page={page} />;
  const crumbsBelow = page.kind === "about" || page.kind === "gallery";
  const content = project ? <ProjectPage page={page}>{source}</ProjectPage> : source;
  return (
    <div className="migrated" data-template={page.kind}>
      <SocialTags page={page} />
      {!crumbsBelow && crumbs}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeGraph(pageGraph(page, visibleQuestions($))) }} />
      {page.css && <style dangerouslySetInnerHTML={{ __html: page.css }} />}
      {service && <div className="enhance" data-booking-root={JSON.stringify({
        path: page.path, initial, serviceId: typeof serviceId === "string" ? serviceId : undefined,
      })} />}
      {service ? <BookingProvider key={page.path} path={page.path} initial={initial}
        serviceId={typeof serviceId === "string" ? serviceId : undefined}>{content}</BookingProvider> : content}
      {crumbsBelow && crumbs}
    </div>
  );
}
