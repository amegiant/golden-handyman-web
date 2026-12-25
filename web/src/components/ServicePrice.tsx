import { money, shownMinimum, type ServicePrice as Price } from "@/lib/service-price";

// Plain text in the first HTML, so search engines and assistants read the
// same words as a visitor: "From $20 per item".
export function ServicePrice({ price }: { price: Price }) {
  const minimum = shownMinimum(price);
  return (
    <div className="service-price">
      <dl>
        <div><dt>From</dt> <dd><b>{money(price.fromCents)}</b>{price.unit && <span> {price.unit}</span>}</dd></div>
        {price.averageCents !== null && (
          <div><dt>Average</dt> <dd><b>{money(price.averageCents)}</b><span> per job</span></dd></div>
        )}
      </dl>
      {minimum && <p>{money(minimum)} minimum order</p>}
    </div>
  );
}
