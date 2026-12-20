import type { ReviewSummary, SitePage } from "@/content/types";
import {
  Actions, Breadcrumbs, Faq, Gallery, HeroImage, LinkGroups, Reviews, Sections, Trust,
} from "./ContentBlocks";
import { EstimateForm } from "./EstimateForm";

export function ProjectPage({ page, reviews }: { page: SitePage; reviews?: ReviewSummary }) {
  return (
    <>
      <div className="shell project-intro">
        <Breadcrumbs links={page.crumbs} />
        <div className={page.image ? "project-grid" : undefined}>
          <div>
            {page.eyebrow && <div className="eyebrow">{page.eyebrow}</div>}
            {page.icon && (
              <span className="service-icon" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={page.icon} />
                </svg>
              </span>
            )}
            <h1>{page.heading}</h1>
            {page.promise && <p className="promise">{page.promise}</p>}
            <p className="summary">{page.lead}</p>
            <Actions />
            <Trust reviews={reviews} />
          </div>
          {page.image && <HeroImage image={page.image} />}
        </div>
      </div>
      <EstimateForm options={page.options} />
      <section className="shell process">
        <h2>How it works</h2>
        <ol>
          <li>Share photos or choose an available time.</li>
          <li>Agree on the price before work begins.</li>
          <li>Plan for a one-hour arrival window.</li>
        </ol>
      </section>
      <Reviews page={page} reviews={reviews} />
      <Gallery images={page.gallery} />
      <div className="shell copy">
        <Sections page={page} />
        <Faq questions={page.faq} />
      </div>
      <LinkGroups groups={page.groups} />
      <section className="shell final-actions">
        <h2>Let’s talk about your project</h2>
        <Actions />
      </section>
    </>
  );
}
