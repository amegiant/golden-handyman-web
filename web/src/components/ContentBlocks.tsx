import { business } from "@/config/business";
import type { ReviewSummary, SitePage } from "@/content/types";
import publicReviews from "../../content/google-reviews.json";

export function ReviewRating({ rating }: { rating?: number }) {
  if (!rating || !Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  return (
    <div className="review-rating" role="img" aria-label={`${rating} out of 5 stars`}>
      <svg viewBox="0 0 116 20" width="116" height="20" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(index => (
          <path key={index} transform={`translate(${index * 24} 0)`} strokeLinejoin="round"
            fill={index < rating ? "currentColor" : "none"} stroke="currentColor"
            d="M10 1 12.9 6.9 19.5 7.8 14.7 12.4 15.9 19 10 15.9 4.1 19 5.3 12.4 .5 7.8 7.1 6.9Z" />
        ))}
      </svg>
      <span>{rating}/5</span>
    </div>
  );
}

// The home page opens with a quick job, easy contact and careful work.
// The other reviews stay in the page, one tap away.
const leading = [4, 7, 3].map(index => publicReviews[index]!);

function Quote({ text, rating }: { text: string; rating: number }) {
  return (
    <figure>
      <ReviewRating rating={rating} />
      <blockquote>{text}</blockquote>
      <figcaption>Posted on Google</figcaption>
    </figure>
  );
}

export function SourceReviews({ reviews }: { reviews?: ReviewSummary }) {
  const others = publicReviews.filter(review => !leading.includes(review));
  return (
    <div className="home-quotes">
      {reviews && <p className="review-count" data-crm="rating">{reviews.rating.toFixed(1)} on Google · {reviews.count} reviews</p>}
      {leading.map(review => <Quote key={review.text} {...review} />)}
      <details>
        <summary>Show {others.length} more reviews</summary>
        {others.map(review => <Quote key={review.text} {...review} />)}
      </details>
    </div>
  );
}

export function Trust({ reviews, compact = false, years = true }: { reviews?: ReviewSummary; compact?: boolean; years?: boolean }) {
  const { google, yelp, thumbtack } = business.ratings;
  const live = !!reviews && reviews.count > 0;
  return (
    <p className="trust">
      <span className="trust-ratings" data-crm={live ? "rating" : undefined}>
        <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
          <path fill="currentColor" d="M10 1 12.9 6.9 19.5 7.8 14.7 12.4 15.9 19 10 15.9 4.1 19 5.3 12.4 .5 7.8 7.1 6.9Z" />
        </svg>
        <b>{live ? reviews.rating.toFixed(1) : google}</b> Google&nbsp;· <b>{yelp}</b> Yelp&nbsp;· <b>{thumbtack}</b> Thumbtack
      </span>
      {compact ? <span className="trust-facts">{years && <>10 years&nbsp;· </>}Guarantee {business.warranty.maximum}&nbsp;· Insured</span> :
        business.trust.map(item => <span className="trust-fact" key={item}>{item}</span>)}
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
