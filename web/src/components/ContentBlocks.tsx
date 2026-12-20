import Image from "next/image";
import { business } from "@/config/business";
import type { LinkGroup, PageImage, PageLink, Question, ReviewSummary, SitePage } from "@/content/types";
import { PhoneLink } from "./PhoneLink";

export function Breadcrumbs({ links }: { links: PageLink[] }) {
  if (links.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>{links.map(({ label, href }, i) => (
        <li key={href}>
          {i === links.length - 1
            ? <span aria-current="page">{label}</span>
            : <a href={href}>{label}</a>}
        </li>
      ))}</ol>
    </nav>
  );
}

export function HeroImage({ image }: { image: PageImage }) {
  return <Image {...image} alt={image.alt} preload unoptimized className="hero-image" />;
}

export function Gallery({ images }: { images?: PageImage[] }) {
  if (!images?.length) return null;
  return (
    <div className="shell gallery" role="region" aria-label="Completed projects" tabIndex={0}>
      {images.map(item => (
        <a key={item.src} href={item.src} aria-label={item.alt || "Open project image"}>
          <Image {...item} alt={item.alt} unoptimized loading="lazy" />
        </a>
      ))}
    </div>
  );
}

export function Actions({ home = false }: { home?: boolean }) {
  return (
    <div className="actions">
      <a className="button" href={home ? "/contact/#request-estimate" : "#request-estimate"}>
        {home ? "Request Service" : "Get an Estimate"}
      </a>
      <PhoneLink />
    </div>
  );
}

export function Trust({ reviews }: { reviews?: ReviewSummary }) {
  return (
    <p className="trust">
      {reviews && reviews.count > 0 && <>{reviews.rating.toFixed(1)} on Google ({reviews.count}) · </>}
      {business.trust.join(" · ")}
    </p>
  );
}

export function Reviews({ page, reviews }: { page: SitePage; reviews?: ReviewSummary }) {
  if (!reviews?.items.length || !reviews.count) return null;
  const local = page.kind === "city" ? reviews.items.filter(item => item.city === page.city) : [];
  const relevant = local.length ? local : reviews.items;
  const rank = (item: (typeof relevant)[number]) => Number(item.services.includes(page.path));
  const ordered = relevant.toSorted((a, b) => rank(b) - rank(a));
  return (
    <section className="shell reviews">
      <h2>{local.length ? `Reviews from ${page.city}` : "Google reviews"}</h2>
      <p>{reviews.rating.toFixed(1)} on Google · {reviews.count} reviews</p>
      {ordered.map(({ text }, i) => <blockquote key={i}>{text}</blockquote>)}
    </section>
  );
}

export function LinkGroups({ groups }: { groups: LinkGroup[] }) {
  return groups.map(({ title, links }) => links.length ? (
    <section className="link-group" key={title}>
      <div className="shell">
        <h2>{title}</h2>
        <ul>{links.map(({ href, label }) => (
          <li key={href}><a href={href}>{label}<span aria-hidden="true">→</span></a></li>
        ))}</ul>
      </div>
    </section>
  ) : null);
}

export function Sections({ page }: { page: SitePage }) {
  return page.sections.map(({ title, text, details }, i) => (
    <section key={i} className="copy-section">
      <h2>{title}</h2>
      <p>{text}</p>
      {details && <details><summary>More details</summary><p>{details}</p></details>}
    </section>
  ));
}

export function Faq({ questions }: { questions: Question[] }) {
  if (!questions.length) return null;
  return (
    <section className="faq" id="faq">
      <h2>Frequently asked questions</h2>
      {questions.map(({ question, answer }) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}

export function ContactDetails() {
  return (
    <address className="contact-details">
      <a href={business.tel}>{business.phone}</a>
      <a href={`mailto:${business.email}`}>{business.email}</a>
      <p>{business.hours.open}<br />{business.hours.closed}</p>
    </address>
  );
}
