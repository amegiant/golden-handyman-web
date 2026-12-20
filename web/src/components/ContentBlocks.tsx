import { business } from "@/config/business";
import type { ReviewSummary, SitePage } from "@/content/types";
import publicReviews from "../../content/google-reviews.json";

export function SourceReviews() {
  return (
    <div className="source-reviews" aria-label="Google reviews" role="region" tabIndex={0}>
      {publicReviews.map((text, i) => (
        <figure key={i}>
          <blockquote>{text}</blockquote>
          <figcaption>
            Posted on Google
            <details>
              <summary>Review source</summary>
              <p>Trustindex verifies that the original source of the review is Google.</p>
            </details>
          </figcaption>
        </figure>
      ))}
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
