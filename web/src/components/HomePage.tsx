import Link from "next/link";
import { business } from "@/config/business";
import { bigJobs, smallJobs } from "@/config/popular-services";
import { cityLinks } from "@/content/service-layout";
import type { PageLink, ReviewSummary, SitePage } from "@/content/types";
import googleReviews from "../../content/google-reviews.json";
import { ReviewRating, Trust } from "./ContentBlocks";
import { EstimateForm } from "./EstimateForm";

type Photo = { src: string; width: number; height: number; alt: string };
type Work = Photo & PageLink;

const team: Photo = { src: "/media/tim-golden-hands-hero-1672.webp", width: 1672, height: 941, alt: "Three people in Tim Golden Hands shirts beside a white van" };
const small: Photo = { src: "/media/denver-tv-mantel-floating-shelves-mounting-portfolio-v2.webp", width: 1089, height: 1445, alt: "TV mounted above a mantel between floating shelves" };
const big: Photo = { src: "/media/herringbone-hall-floor.webp", width: 1440, height: 1170, alt: "New herringbone floor in an office hall" };

// Finished jobs from the gallery, half small and half big, shown whole and never cropped.
const work: Work[][] = [[
  { src: "/media/white-patio-pergola.webp", width: 1180, height: 975, alt: "White pergola built on a stone patio", href: "/services/assembly-home-safety/gazebo-pergola-assembly/", label: "Pergola on a patio" },
  { src: "/media/IMG_7043.webp", width: 1536, height: 1152, alt: "Sixteen framed posters hung in two straight rows", href: "/services/handyman-repairs/picture-hanging/", label: "Sixteen posters, two straight rows" },
  { src: "/media/forest-stairwell-accent-wall.webp", width: 1000, height: 894, alt: "Forest mural on the wall of a painted staircase", href: "/services/renovation-property-improvements/", label: "Accent wall on the stairs" },
], [
  { src: "/media/pull-down-faucet-black-sink.webp", width: 1000, height: 750, alt: "Pull-down faucet over a black kitchen sink", href: "/services/plumbing-fixtures/faucet-replacement/", label: "New faucet and sink" },
  { src: "/media/desk-office-tim-golden-hands-v2.webp", width: 1295, height: 1214, alt: "Office with new floors and assembled desks", href: "/services/renovation-property-improvements/office-renovation/", label: "Office, ready to move in" },
  { src: "/media/brick-wall-projector-screen.webp", width: 1280, height: 960, alt: "Projector screen mounted on a brick wall", href: "/services/tv-entertainment-setup/", label: "Projector screen on brick" },
]];

// The nine overviews under short names. Each opens the full list of that kind of work.
const sections: PageLink[] = [
  { href: "/services/handyman-repairs/", label: "Repairs" },
  { href: "/services/plumbing-fixtures/", label: "Plumbing" },
  { href: "/services/kitchen-bathroom-fittings/", label: "Kitchen and bath" },
  { href: "/services/doors-window-screens/", label: "Doors and screens" },
  { href: "/services/assembly-home-safety/", label: "Assembly" },
  { href: "/services/tv-entertainment-setup/", label: "TV and sound" },
  { href: "/services/outdoor-repairs-installations/", label: "Outdoor work" },
  { href: "/services/renovation-property-improvements/", label: "Renovation" },
  { href: "/services/property-maintenance/", label: "Property maintenance" },
];

// The first cities stay in view. The rest open on request, like on the service pages.
const nearest = ["Denver", "Aurora", "Lakewood", "Centennial", "Littleton", "Englewood", "Arvada", "Highlands Ranch", "Parker", "Boulder"];

const quotes = [[4, "TV mounting"], [0, "Toilet repair"], [8, "Homes and commercial projects"]] as const;

const steps = [
  ["Write to us", "Tell us what needs to be done and add a few photos. One job or a whole list, both are fine."],
  ["Agree on the price", "We reply by email. You know the work, the price and the day before anything starts."],
  ["We do the work", `Our workmanship has a guarantee of ${business.warranty.maximum}, depending on the job.`],
];

function Picture({ photo, eager, sizes }: { photo: Photo; eager?: boolean; sizes?: string }) {
  return (
    // The files are already compressed WebP in the sizes that this page needs.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} sizes={sizes}
      loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
  );
}

function Jobs({ id, title, text, photo, links }: { id: string; title: string; text: string; photo: Photo; links: PageLink[] }) {
  return (
    <section className={"home-jobs " + id} aria-labelledby={id + "-title"}>
      <div>
        <h2 id={id + "-title"}>{title}</h2>
        <p>{text}</p>
        <ul>{links.map(({ href, label }) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
      </div>
      <Picture photo={photo} />
    </section>
  );
}

const city = ({ href, label }: PageLink) => <a key={href} href={href}>{label}</a>;

export function HomePage({ page, reviews, logos }: { page: SitePage; reviews?: ReviewSummary; logos: string }) {
  const { google, yelp, thumbtack } = business.ratings;
  return (
    <article className="home">
      <header className="home-hero">
        <div>
          <h1>{page.h1}</h1>
          <p>Small fixes and bigger projects for homes, rentals and offices. Tell us what needs to be done, and we’ll reply by email.</p>
          <div className="home-actions">
            <a className="button gh-request" href="#request-estimate">Request an estimate</a>
            <a className="button home-call" href={business.tel}>Call {business.phone}</a>
          </div>
          <Trust reviews={reviews} compact />
        </div>
        <Picture photo={team} eager />
      </header>

      <div className="home-split">
        <Jobs id="small-jobs" title="Small jobs" text="One fix or a whole list in the same visit." photo={small} links={smallJobs} />
        <Jobs id="big-jobs" title="Bigger projects" text="From one room to regular care for a rental or an office." photo={big} links={bigJobs} />
      </div>
      <nav className="shell home-all" aria-label="All services">
        <Link href="/services/" prefetch={false}>All services</Link>
        {sections.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
      </nav>

      <section className="shell home-reviews" aria-labelledby="home-reviews-title">
        <div>
          <h2 id="home-reviews-title">What our customers say</h2>
          <p className="home-score"><b>{google}</b> on Google</p>
          <p>{yelp} on Yelp and {thumbtack} on Thumbtack</p>
          <a href={business.googleMaps} target="_blank" rel="noopener noreferrer">Read reviews on Google</a>
        </div>
        <div className="home-quotes">
          {quotes.map(([index, job]) => {
            const { text, rating } = googleReviews[index]!;
            return (
              <figure key={index}>
                <ReviewRating rating={rating} />
                <blockquote>{text}</blockquote>
                <figcaption>{job}. Posted on Google</figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <section className="shell home-work" aria-labelledby="home-work-title">
        <div className="home-heading">
          <h2 id="home-work-title">Jobs we’ve finished</h2>
          <Link href="/gallery/" prefetch={false}>See all projects</Link>
        </div>
        <div className="home-photos">
          {work.map((row, i) => (
            <div key={i}>
              {row.map(({ href, label, ...photo }) => (
                <a key={photo.src} href={href} style={{ flexGrow: photo.width / photo.height }}>
                  <Picture photo={photo} /><span>{label}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="shell home-business gh-site" aria-labelledby="tg-commercial-title">
        <div>
          <h2 id="tg-commercial-title">Rentals, offices and shops</h2>
          <p>Tenant moved out? Send us the whole list. We also repair, paint and set up offices and shops.</p>
          <p className="home-links">
            <a href="/services/property-maintenance/rental-turnover-repairs/">Rental turnover</a>
            <a href="/services/property-maintenance/office-shop-repairs/">Office and shop repairs</a>
            <a href="/services/property-maintenance/recurring-property-maintenance/">Property maintenance</a>
          </p>
        </div>
        <div className="tg-commercial">
          <h3>Places we’ve worked at</h3>
          <div className="tg-commercial__inner" dangerouslySetInnerHTML={{ __html: logos }} />
        </div>
      </section>

      <section className="shell home-steps" aria-labelledby="home-steps-title">
        <h2 id="home-steps-title">How it works</h2>
        <ol>{steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>

      <section className="home-request" id="request-estimate" aria-labelledby="home-request-title">
        <div className="shell">
          <div>
            <h2 id="home-request-title">Tell us what needs to be done</h2>
            <p>One job or a whole list. Add photos if you have them. We’ll reply by email.</p>
            <p>In a hurry? <a href={business.tel}>Call</a> or <a href={business.sms}>text</a> {business.phone}.</p>
          </div>
          <EstimateForm embedded />
        </div>
      </section>

      <section className="shell home-cities" aria-labelledby="home-cities-title">
        <h2 id="home-cities-title">Where we work</h2>
        <p>Denver and the cities around it. We come to you.</p>
        <div className="area-chips">
          {nearest.map(name => cityLinks.find(link => link.label === name)!).map(city)}
          <details>
            <summary>More cities</summary>
            <div className="area-chips">
              {cityLinks.filter(link => !nearest.includes(link.label)).sort((a, b) => a.label.localeCompare(b.label)).map(city)}
            </div>
          </details>
        </div>
      </section>
    </article>
  );
}
