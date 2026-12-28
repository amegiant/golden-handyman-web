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
import { isService, readsPrices, readsReviews, usesServiceLayout, type SitePage, type ReviewSummary } from "@/content/types";
import { serviceLayout } from "@/content/service-layout";
import { ServicePage } from "./ServicePage";
import { ProjectPage } from "./ProjectPage";
import { Breadcrumbs, SocialTags } from "./PageSeo";
import { EstimateForm } from "./EstimateForm";
import { LocalProjects } from "./LocalWork";
import { isAreaPage, localWork, type LocalWork } from "@/server/local-work";
import { Award } from "./Award";
import { Reviews, SourceReviews, Trust } from "./ContentBlocks";
import { requestOptions } from "@/lib/request-options";
import { reviewSummary } from "@/server/reviews";
import { visibleQuestions } from "@/content/questions";
import { answerPrice, placePrices, priceNote, repairPrice, servicePrice } from "@/content/service-prices";
import { servicePrices } from "@/server/service-prices";
import { BookingProvider } from "./RequestPaths";
import { GalleryPage } from "./WorkGallery";

type Props = { page: SitePage; reviews?: ReviewSummary; prices?: Offer[]; work?: LocalWork };

// Render just the ancestors of interactive regions as React elements. The
// sanitized public copy remains static HTML and works without hydration.
function PageContent({ page, reviews, prices, work, $ }: Props & { $: CheerioAPI }) {
  const slots = ".slot-local-projects, .slot-estimate, .slot-reviews, .slot-trust, .slot-award";
  const parents = new Set($(slots).parents().toArray());
  function render(node: AnyNode, key: number): ReactNode {
    if (node.type === "text") return node.data;
    if (node.type !== "tag") return null;
    const el = $(node);
    if (el.hasClass("slot-local-projects")) return (
      <div className="gh-shell local-story" key={key}>
        <LocalProjects page={page} work={work} />
        <Reviews page={page} reviews={reviews} />
      </div>
    );
    if (el.hasClass("slot-estimate")) return (
      <Fragment key={key}>
        {page.kind === "booking" && !!prices?.length && (
          <nav className="booking-directory" aria-label="Pick a time">
            <strong>Pick a time</strong>
            {prices.map(({ path, laborCents }) => (
              <a key={path} href={path + "#pick-a-time"}>{getPage(path)?.heading} · from {laborPrice(laborCents)}, labor</a>
            ))}
          </nav>
        )}
        <EstimateForm embedded {...requestOptions(page)} />
      </Fragment>
    );
    if (el.hasClass("slot-reviews")) return <SourceReviews key={key} reviews={reviews} />;
    if (el.hasClass("slot-trust")) return (
      <Trust key={key} reviews={reviews} compact={page.kind === "city"} award={page.kind === "city" || page.kind === "home"} />
    );
    if (el.hasClass("slot-award")) return <Award key={key} card />;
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
  const unified = usesServiceLayout(page.kind);
  const service = isService(page.kind);
  const [reviews, work, prices, pictures, amounts] = await Promise.all([
    readsReviews(page.kind) ? reviewSummary(fetch, page.city) : undefined,
    localWork(page),
    readsPrices(page.kind) ? offers(page.path) : [],
    projectPictures(page),
    servicePrices(page),
  ]);
  const $ = prepareDocument(page);
  // Before the questions are read, so the visible answer and the FAQ data agree.
  if (service) {
    placePrices($, page, amounts);
    answerPrice($, page, amounts);
  }
  const questions = visibleQuestions($);
  if (page.kind === "city") placePictures($, page, pictures);
  const hasReviews = reviews?.items.some(item => !page.city || !item.city || item.city === page.city);
  if (!unified && (work || (isAreaPage(page) && hasReviews))) {
    const site = $(".gh-site").first();
    const view = site.children(".gh-view").first();
    const first = (view.length ? view : site).children().first();
    const intro = first.next(".gh-city-local");
    (intro.length ? intro : first).after('<div class="slot-local-projects"></div>');
  }
  const source = unified
    ? <ServicePage page={page} data={serviceLayout($, page)} pictures={pictures} reviews={reviews} work={work}
      price={service ? servicePrice(page, amounts) : undefined}
      repair={service ? repairPrice(page, amounts) : undefined}
      priceNote={service ? priceNote(page, amounts) : undefined} />
    : page.kind === "gallery" ? <GalleryPage page={page} pictures={pictures} /> :
      <PageContent $={$} page={page} reviews={reviews} prices={prices} work={work} />;
  const serviceId = page.schema.find(n => n["@type"] === "Service")?.["@id"];
  const initial = service ? pricePreview(prices[0]) : undefined;
  const crumbs = <Breadcrumbs page={page} />;
  const content = page.kind === "city" ? <ProjectPage page={page}>{source}</ProjectPage> : source;
  return (
    <div className="migrated" data-template={page.kind} data-service-layout={unified || undefined}>
      <SocialTags page={page} />
      {crumbs}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeGraph(pageGraph(page, questions)) }} />
      {!unified && page.kind !== "gallery" && page.css && <style dangerouslySetInnerHTML={{ __html: page.css }} />}
      {service && <div className="enhance" data-booking-root={JSON.stringify({
        path: page.path, initial, serviceId: typeof serviceId === "string" ? serviceId : undefined,
      })} />}
      {service ? <BookingProvider key={page.path} path={page.path} initial={initial}
        serviceId={typeof serviceId === "string" ? serviceId : undefined}>{content}</BookingProvider> : content}
    </div>
  );
}
