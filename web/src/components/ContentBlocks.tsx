import { business } from "@/config/business";
import type { ReviewSummary, SitePage } from "@/content/types";
import publicReviews from "../../content/google-reviews.json";

export function SourceReviews({ reviews }: { reviews?: ReviewSummary }) {
  return (
    <>
      {reviews && <p className="review-count" data-crm="rating">{reviews.rating.toFixed(1)} on Google · {reviews.count} reviews</p>}
      <div className="source-reviews" aria-label="Google reviews" role="region" tabIndex={0}>
        {publicReviews.map((text, i) => (
          <figure key={i}>
            <blockquote>{text}</blockquote>
            <figcaption>
              Posted on Google
              <details className={text.length > 190 ? "review-expand" : undefined}>
                <summary>{text.length > 190 ? "Read full review and source" : "Review source"}</summary>
                <p>Trustindex verifies that the original source of the review is Google.</p>
              </details>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

export function Trust({ reviews }: { reviews?: ReviewSummary }) {
  return (
    <p className="trust">
      {reviews && reviews.count > 0 && <span data-crm="rating">{reviews.rating.toFixed(1)} on Google ({reviews.count} reviews)</span>}
      {business.trust.map(item => <span key={item}>{item}</span>)}
    </p>
  );
}

export function Reviews({ page, reviews }: { page: SitePage; reviews?: ReviewSummary }) {
  if (!reviews?.items.length || !reviews.count) return null;
  const local = page.city ? reviews.items.filter(item => item.city === page.city) : [];
  const relevant = local.length ? local : page.city ? reviews.items.filter(item => !item.city) : reviews.items;
  if (!relevant.length) return null;
  const rank = (item: (typeof relevant)[number]) => Number(item.services.includes(page.path));
  const ordered = relevant.toSorted((a, b) => rank(b) - rank(a)).slice(0, 3);
  return (
    <section className="approved-reviews" data-crm="reviews">
      <h2>{local.length ? `Reviews from ${page.city}` : "Google reviews"}</h2>
      <p>{reviews.rating.toFixed(1)} on Google · {reviews.count} reviews overall</p>
      <div className="approved-quotes">{ordered.map(({ text }, i) => <blockquote key={i}>{text}</blockquote>)}</div>
    </section>
  );
}
