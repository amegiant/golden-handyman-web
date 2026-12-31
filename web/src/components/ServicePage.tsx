import Link from "next/link";
import { business } from "@/config/business";
import { editedPhoto, portfolio, team } from "@/content/portfolio";
import { serviceBrief } from "@/content/service-briefs";
import { type serviceLayout, cityLinks, locationGuides } from "@/content/service-layout";
import { questionIcon, serviceIcon } from "@/content/icons";
import { isService, type SitePage, type ReviewSummary } from "@/content/types";
import { requestOptions } from "@/lib/request-options";
import type { LocalWork } from "@/server/local-work";
import type { VisiblePicture } from "@/server/photos/image";
import googleReviews from "../../content/google-reviews.json";
import { ReviewAuthor, ReviewRating, Reviews, Trust } from "./ContentBlocks";
import { chosenReviews } from "@/content/service-reviews";
import { EstimateForm } from "./EstimateForm";
import { Icon, RoundIcon } from "./Icon";
import { ServiceReviews } from "./ServiceReviews";
import type { ServicePrice as Price } from "@/lib/service-price";
import { ServicePrice } from "./ServicePrice";
import { BookingLink, BookingPanel } from "./RequestPaths";
import { WorkGallery } from "./WorkGallery";
import { LocalProjects } from "./LocalWork";

type Props = { page: SitePage; data: ReturnType<typeof serviceLayout>; pictures: VisiblePicture[]; reviews?: ReviewSummary; work?: LocalWork; price?: Price; repair?: Price; priceNote?: string };
type Review = { text: string; rating: number; name: string; date: string; jobs: string[]; groups: string[] };
const byLength = (googleReviews as Review[]).toSorted((a, b) => a.text.length - b.text.length);

// A visitor should first read about the job on this page, then about the same
// kind of work, then general praise. Equal matches keep the shorter one first.
export function reviewsFor(path: string) {
  const rank = ({ jobs, groups }: Review) =>
    jobs.some(job => path.includes(job)) ? 3 :
      groups.some(group => path.includes(group)) ? 2 :
        jobs.length || groups.length ? 0 : 1;
  return byLength.toSorted((a, b) => rank(b) - rank(a));
}

const steps = [
  ["mail", "Send your request", "Describe the work and add photos if they help show the space."],
  ["badge-dollar-sign", "Confirm the price", "We review the details with you and agree on scope, price and timing."],
  ["hammer", "Get the work done", "We complete the agreed work at your property."],
] as const;

function Arrow() {
  return <svg className="service-arrow" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M4 16 16 4M5 4h11v11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function Quotes({ items }: { items: Review[] }) {
  return (
    <div className="service-quotes">
      {items.map(({ text, rating, name, date }) => (
        <figure key={text}>
          <ReviewRating rating={rating} />
          <blockquote>{text}</blockquote>
          <figcaption><ReviewAuthor name={name} date={date} /></figcaption>
        </figure>
      ))}
    </div>
  );
}

function Areas({ page }: { page: SitePage }) {
  const { city } = page;
  const guides = locationGuides(page.path);
  const current = cityLinks.filter(link => link.label === city);
  const popular = [city, "Denver", "Aurora", "Centennial", "Lakewood", "Boulder"];
  const first = [...current, ...cityLinks.filter(link => link.label !== city && popular.includes(link.label))];
  const more = cityLinks.filter(link => !popular.includes(link.label)).sort((a, b) => a.label.localeCompare(b.label));
  const chip = ({ href, label }: typeof cityLinks[number]) => <a key={href} href={href}><Icon name="map-pin" size={18} />{label}</a>;
  return (
    <section className="service-places">
      <h2>Service areas</h2>
      {guides.length > 0 && (
        <ul className="service-location-guides">
          {guides.map(({ href, label }) => <li key={href}><a href={href}>{label}</a></li>)}
        </ul>
      )}
      <div className="area-chips">
        {first.map(chip)}
        <details>
          <summary>More cities</summary>
          <div className="area-chips">{more.map(chip)}<Link href="/services/service-areas/" prefetch={false}>All service areas</Link></div>
        </details>
      </div>
    </section>
  );
}

export function ServicePage({ page, data, pictures, reviews, work, price, repair, priceNote }: Props) {
  const brief = serviceBrief(page.path, page.edits);
  const projects = portfolio(page, pictures);
  const quotes = reviewsFor(page.path);
  const chosen = chosenReviews(page.path);
  const bookable = isService(page.kind);
  const name = data.h1.replace(/ in (?:the )?(?:Denver(?: Area)?|Centennial|Greenwood Village)(?:, CO)?$/i, "");
  return (
    <article className="service-page">
      <div className="shell service-top" data-layout={projects.length <= 2 ? "paired" : "wide"}>
        <header className="service-intro">
          <h1>{data.h1}</h1>
          <p>{brief.intro}</p>
          {(price || priceNote) && <ServicePrice name={name} city={page.city} price={price} repair={repair} note={priceNote} />}
          <div className="gh-actions service-actions">
            <a className="button service-call" href={business.tel} aria-label={"Call Now " + business.phone}>
              <svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinejoin="round">
                <path d="M7 3H4a1 1 0 0 0-1 1C3 13.3 10.7 21 20 21a1 1 0 0 0 1-1v-3l-5-2-2 2a15 15 0 0 1-7-7l2-2z" />
              </svg>
              Call<span> {business.phone}</span>
            </a>
            <a className="button gh-request" href="#request-estimate">Request an estimate</a>
            {bookable && <div className="enhance" data-price-root><BookingLink /></div>}
          </div>
          <Trust compact />
        </header>

        <section className="service-scope">
          <h2>What’s included</h2>
          <ul>{brief.included.map(text => <li key={text}>{text}</li>)}</ul>
        </section>

        <div className="service-work" id={data.photoAnchor}>
          <div className="service-work-heading">
            {projects.length ? <h2 id={data.photo?.id}>{data.photo?.text ?? "Our work"}</h2> : <h2>Our team</h2>}
            <Link href="/gallery/" prefetch={false}>{projects.length ? "Gallery" : "All projects"} <Arrow /></Link>
          </div>
          <WorkGallery photos={projects.length ? projects : [editedPhoto(team, page.edits)]} />
        </div>
      </div>

      {bookable && <div className="enhance" data-window-root><BookingPanel /></div>}
      <section className="service-request" id="request-estimate" aria-labelledby="ghsr-heading">
        <div className="shell service-request-inner">
          <div className="service-form-title">
            <h2 id="ghsr-heading">{data.form?.text ?? "Request an estimate"}</h2>
            <p id={brief.estimate?.id}>
              {brief.estimate?.prompt ?? "Tell us what you need."} You can include up to five photos.
            </p>
            <a href={business.tel}>Prefer to talk? Call {business.phone}</a>
          </div>
          <EstimateForm embedded {...requestOptions(page)} />
        </div>
      </section>

      <div className="shell service-body">
        {data.tip && (
          <section className="service-tip" aria-labelledby={data.tip.id}>
            <h2 id={data.tip.id}><RoundIcon name="lightbulb" />{data.tip.title}</h2>
            <p>{data.tip.text}</p>
          </section>
        )}
        <section className="service-steps">
          <h2>How it works</h2>
          <ol>{steps.map(([icon, title, copy]) => <li key={title}><RoundIcon name={icon} /><h3>{title}</h3><p>{copy}</p></li>)}</ol>
        </section>

        {data.job && (
          <section className="service-job" aria-labelledby={data.job.id}>
            <h2 id={data.job.id}>{data.job.title}</h2>
            <ol>{data.job.steps.map(text => <li key={text}>{text}</li>)}</ol>
          </section>
        )}

        <section className="service-faq" aria-label="Frequently asked questions">
          <h2 id={data.faq?.id}>{data.faq?.text ?? "Frequently asked questions"}</h2>
          <div>
            {data.questions.map(({ question, id, html }) => (
              <details key={question}>
                <summary><RoundIcon name={questionIcon(question)} /><h3 id={id}>{question}</h3></summary>
                <p dangerouslySetInnerHTML={{ __html: html }} />
              </details>
            ))}
          </div>
        </section>

        <section className="service-reviews" id="gh-google-reviews">
          {chosen ? (
            <>
              <h2 id={data.review?.id}>What our customers say</h2>
              <ServiceReviews {...chosen} />
              <Reviews page={page} reviews={reviews} />
            </>
          ) : (
            <>
              <h2 id={data.review?.id}>{data.review?.text ?? "What our customers say on Google"}</h2>
              <Quotes items={quotes.slice(0, 3)} />
              <a className="review-profile" href={business.googleMaps} target="_blank" rel="noopener noreferrer">Read reviews on Google</a>
              <details>
                <summary>Show more</summary>
                <Reviews page={page} reviews={reviews} />
                <Quotes items={quotes.slice(3)} />
              </details>
            </>
          )}
        </section>

        <details className="service-more">
          <summary><RoundIcon name="book-open-text" />More about {name}</summary>
          <div className="gh-site service-notes" dangerouslySetInnerHTML={{ __html: data.notes }} />
          <LocalProjects page={page} work={work} />
        </details>

        <section className="service-related">
          <h2>Related services</h2>
          <div>{data.links.map(({ label, href }) => (
            <a href={href} key={href}><RoundIcon name={serviceIcon(href)} />{label}<Arrow /></a>
          ))}</div>
        </section>
        <Areas page={page} />
      </div>
    </article>
  );
}
