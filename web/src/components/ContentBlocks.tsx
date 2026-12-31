import { business } from "@/config/business";
import type { ReviewSummary, SitePage } from "@/content/types";
import { Award } from "./Award";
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

// Google shows who wrote each review and when. The site shows the same, with the last name shortened.
export function ReviewAuthor({ name, date }: { name: string; date?: string }) {
  if (!date) return <><b>{name}</b> on Google</>;
  if (date.length === 4) return <><b>{name}</b> on Google, <time dateTime={date}>{date}</time></>;
  const month = new Date(date + "-15T12:00:00Z").toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return <><b>{name}</b> on Google, <time dateTime={date}>{month}</time></>;
}

export function SourceReviews({ reviews }: { reviews?: ReviewSummary }) {
  return (
    <>
      {reviews && <p className="review-count" data-crm="rating">{reviews.rating.toFixed(1)} on Google · {reviews.count} reviews</p>}
      <div className="source-reviews" aria-label="Google reviews" role="region" tabIndex={0}>
        {publicReviews.map(({ text, rating, name, date }, i) => (
          <figure key={i}>
            <ReviewRating rating={rating} />
            <blockquote>{text}</blockquote>
            <figcaption>
              <ReviewAuthor name={name} date={date} />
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

type TrustProps = { reviews?: ReviewSummary; compact?: boolean; award?: boolean };

export function Trust({ reviews, compact = false, award = false }: TrustProps) {
  const { google, taskrabbit, thumbtack, yelp } = business.ratings;
  const live = !!reviews && reviews.count > 0;
  const [years, warranty, prices, insured] = business.trust;
  const fact = (text: string) => <span className="trust-fact">{text}</span>;
  return (
    <p className={award ? "trust awarded" : "trust"}>
      <span className="trust-ratings" data-crm={live ? "rating" : undefined}>
        <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
          <path fill="currentColor" d="M10 1 12.9 6.9 19.5 7.8 14.7 12.4 15.9 19 10 15.9 4.1 19 5.3 12.4 .5 7.8 7.1 6.9Z" />
        </svg>
        <b>{business.reviews}+ reviews:</b> <b>{live ? reviews.rating.toFixed(1) : google}</b>&nbsp;Google&nbsp;· <b>{taskrabbit}</b>&nbsp;TaskRabbit&nbsp;·{" "}
        <b>{thumbtack}</b>&nbsp;Thumbtack&nbsp;· <b>{yelp}</b>&nbsp;Yelp
      </span>
      {/* The owner's order: experience, the guarantee, then prices and insurance on one line. */}
      {fact(years)} {fact(compact ? "Guarantee " + business.warranty.general : warranty)}{" "}
      <span className="trust-pair">{fact(prices)} {fact(insured)}</span>
      {award && <Award />}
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
