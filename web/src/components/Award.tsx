import { business } from "@/config/business";

// The badge of the award company, unchanged. It stands beside the reviews on the home and
// city pages, and in a card of its own on About. The award names Centennial, so the words do too.
export function Award({ card = false }: { card?: boolean }) {
  const { href, name, detail } = business.award;
  return (
    <a className={card ? "award award-card" : "award"} href={href} target="_blank" rel="nofollow noopener">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/quality-business-awards-2026-winner.webp" alt={`${name} winner badge for ${business.name}`}
        width="372" height="313" loading={card ? "lazy" : "eager"} decoding="async" fetchPriority="low" />
      <span className="award-text"><b>{name}</b> <span>{detail}</span></span>
    </a>
  );
}
