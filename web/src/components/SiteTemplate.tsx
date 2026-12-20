import { business } from "@/config/business";
import { pageGraph, serializeGraph } from "@/content/schema";
import { isService, type SitePage } from "@/content/types";
import {
  Actions, Breadcrumbs, ContactDetails, Faq, Gallery, HeroImage, LinkGroups, Sections,
} from "./ContentBlocks";
import { EstimateForm } from "./EstimateForm";
import { ProjectPage } from "./ProjectPage";

type Props = { page: SitePage };

function HomePage({ page }: Props) {
  return (
    <>
      <div className="shell home-hero">
        <div>
          <div className="eyebrow">{page.eyebrow}</div>
          <h1>{page.heading.endsWith(" in Denver")
            ? <>{page.heading.slice(0, -"in Denver".length)}<br /><em>in Denver</em></>
            : page.heading}</h1>
          <p className="lead">{page.lead}</p>
          <Actions home />
          <p className="home-note">We offer discounts for seniors, military personnel, and people with disabilities.</p>
        </div>
        {page.image && (
          <figure>
            <HeroImage image={page.image} />
            <figcaption>{business.name}<span>Your next project starts here.</span></figcaption>
          </figure>
        )}
      </div>
      <LinkGroups groups={page.groups.slice(0, 1)} />
      <Gallery images={page.gallery} />
      <LinkGroups groups={page.groups.slice(1)} />
    </>
  );
}

function InformationPage({ page }: Props) {
  const Title = page.kind === "about" || page.kind === "gallery" ? "h2" : "h1";
  const Wrapper = page.kind === "article" ? "article" : "div";
  return (
    <Wrapper>
      <div className="shell info-hero">
        <Breadcrumbs links={page.crumbs} />
        {page.eyebrow && <div className="eyebrow">{page.eyebrow}</div>}
        <Title>{page.heading}</Title>
        {page.published && (
          <p className="byline">
            By {business.name} · <time dateTime={page.published}>{new Date(page.published)
              .toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</time>
          </p>
        )}
        {page.promise && <p className="promise">{page.promise}</p>}
        <p className="lead">{page.lead}</p>
        {page.kind === "contact" && <ContactDetails />}
      </div>
      {["contact", "booking"].includes(page.kind) && <EstimateForm />}
      <Gallery images={page.gallery} />
      <div className="shell copy">
        <Sections page={page} />
        <Faq questions={page.faq} />
      </div>
      <LinkGroups groups={page.groups} />
    </Wrapper>
  );
}

export function SiteTemplate({ page }: Props) {
  return (
    <div className="template" data-template={page.kind}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeGraph(pageGraph(page)) }} />
      {page.kind === "home" ? <HomePage page={page} />
        : isService(page.kind) || page.kind === "city"
          ? <ProjectPage page={page} />
          : <InformationPage page={page} />}
    </div>
  );
}
