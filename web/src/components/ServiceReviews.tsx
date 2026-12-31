import { business } from "@/config/business";
import type { ServiceReview } from "@/content/service-reviews";
import { ReviewAuthor, ReviewRating } from "./ContentBlocks";

const yelp = "https://www.yelp.com";
const outside = { target: "_blank", rel: "noopener noreferrer" };

// Yelp's own code for one review. Without its script the visitor still has the links.
// The card is about 205 px plus the lines of text and shows the first 300 characters or so.
function YelpCard({ id, author, name, length }: Extract<ServiceReview, { source: "yelp" }>) {
  const lines = Math.ceil(Math.min(length, 300) / 44);
  return (
    <div className="yelp-card" data-yelp-card style={{ minHeight: 205 + lines * 18 }}>
      <span className="yelp-review" data-review-id={id} data-hostname="www.yelp.com">
        Read <a href={`${yelp}/user_details?userid=${author}`} rel="nofollow noopener">{name}</a>&apos;s{" "}
        <a href={`${yelp}/biz/tim-golden-hands-denver?hrid=${id}`} rel="nofollow noopener">review</a> of{" "}
        <a href={`${yelp}/biz/EtKGVUVIzaBZykLo7JW4DQ`} rel="nofollow noopener">Tim Golden Hands</a> on{" "}
        <a href={yelp} rel="nofollow noopener">Yelp</a>
      </span>
    </div>
  );
}

export function ServiceReviews({ items, note }: { items: ServiceReview[]; note?: string }) {
  return (
    <>
      {note && <p className="review-note">{note}</p>}
      <div className="service-quotes">
        {items.map(review => review.source === "yelp" ? <YelpCard key={review.id} {...review} /> : (
          <figure key={review.name}>
            <ReviewRating rating={review.rating} />
            <blockquote>{review.text}</blockquote>
            <figcaption>
              <ReviewAuthor name={review.name} date={review.date} />
              {review.about && !note && <span className="review-about">About {review.about} in general</span>}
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
