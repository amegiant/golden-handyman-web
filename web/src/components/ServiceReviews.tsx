import { business } from "@/config/business";
import type { ServiceReview } from "@/content/service-reviews";
import { ReviewAuthor, ReviewRating } from "./ContentBlocks";

const outside = { target: "_blank", rel: "noopener noreferrer" };

export function ServiceReviews({ items, note }: { items: ServiceReview[]; note?: string }) {
  // One row looks the same: stars on all its cards or on none.
  const rated = items.every(review => review.rating);
  return (
    <>
      {note && <p className="review-note">{note}</p>}
      <div className="service-quotes">
        {items.map(review => (
          <figure key={review.name}>
            {rated && <ReviewRating rating={review.rating} />}
            <blockquote>{review.text}</blockquote>
            <figcaption>
              <ReviewAuthor name={review.name} date={review.date} />
              <a className="review-link" href={business.googleMaps} {...outside}
                aria-label={`Read on Google the review by ${review.name}`}>Read on Google</a>
            </figcaption>
          </figure>
        ))}
      </div>
      <a className="review-profile" href={business.googleMaps} {...outside}>
        {business.ratings.google} on Google from {business.googleReviews.count} reviews, {business.googleReviews.read}
      </a>
    </>
  );
}
