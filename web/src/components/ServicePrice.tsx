import { money, shownMinimum, type ServicePrice as Price } from "@/lib/service-price";

function Amount({ label, cents, unit }: { label: string; cents: number; unit?: string | null }) {
  return <div><dt>{label}</dt> <dd><b>{money(cents)}</b>{unit && <span> {unit}</span>}</dd></div>;
}

type Props = { name: string; city?: string | null; price?: Price; repair?: Price; note?: string };

// Plain text in the first HTML, so search engines and assistants read the same
// words as a visitor. The first line says whose price it is, where and for what:
// "Tim Golden Hands in Denver: Shelf Installation. From $15 per shelf".
export function ServicePrice({ name, city, price, repair, note }: Props) {
  const minimum = price && shownMinimum(price);
  const average = price?.averageCents;
  return (
    <div className="service-price">
      <p className="service-price-name">{`Tim Golden Hands in ${city || "Denver"}: ${name}`}</p>{" "}
      {price && (
        <dl>
          {repair ? <>
            <Amount label="Repair from" cents={repair.fromCents} />{" "}
            <Amount label="Replacement" cents={price.fromCents} unit="flat price" />
          </> : <>
            <Amount label={price.flat ? "Flat price" : "From"} cents={price.fromCents} unit={price.unit} />{" "}
            {average ? <Amount label="Average" cents={average} unit="per job" />
              : minimum && <Amount label="Minimum" cents={minimum} unit="per visit" />}
          </>}
        </dl>
      )}{" "}
      {minimum && (average ? <p>{money(minimum)} minimum per visit</p>
        : <p>Every visit has a {money(minimum)} minimum, even for one small job. You can combine several jobs in one visit.</p>)}{" "}
      {note && <p>{note}</p>}
    </div>
  );
}
