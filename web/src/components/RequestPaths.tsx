"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { laborPrice, type Offer } from "@/lib/booking";
import { LeadForm } from "./LeadForm";

export type BookingChoice = { laborCents: number; available: boolean };
type BookingState = { offer?: Offer; change?: (next: Offer | null, message: string) => void; notice?: string };
const Availability = createContext<BookingState>({});

export function BookingProvider({ path, initial, serviceId, children }: {
  path: string; initial?: Offer; serviceId?: string; children: ReactNode;
}) {
  const [current, setOffer] = useState(initial);
  // The public API sends only a project amount. Reject ambiguous offers
  // before displaying the amount or creating the corresponding Offer.
  const offer = current?.path === path && Object.keys(current).every(key => ["path", "laborCents", "slots"].includes(key)) &&
    Array.isArray(current.slots) && current.slots.length &&
    Number.isSafeInteger(current.laborCents) && current.laborCents > 0 ? current : undefined;
  const [notice, setNotice] = useState("");
  const changed = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/booking?path=" + encodeURIComponent(path), {
      signal: controller.signal, cache: "no-store", redirect: "error",
    }).then(response => response.json()).then(data => {
      if (!controller.signal.aborted && !changed.current) setOffer(data.offer?.path === path ? data.offer : undefined);
    }).catch(() => {
      if (!controller.signal.aborted && !changed.current) setOffer(undefined);
    });
    return () => controller.abort();
  }, [path]);

  function change(next: Offer | null, message: string) {
    changed.current = true;
    setNotice(message);
    setOffer(next ?? undefined);
  }

  const schema = offer && serviceId && {
    "@context": "https://schema.org", "@type": "Offer", "@id": serviceId + "-starting-offer",
    name: "Starting labor price", itemOffered: { "@id": serviceId },
    priceSpecification: { "@type": "PriceSpecification", minPrice: offer.laborCents / 100, priceCurrency: "USD" },
  };
  return (
    <Availability.Provider value={{ offer, change, notice }}>
      {schema && <script data-booking-schema type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replaceAll("<", "\\u003c"),
      }} />}
      {children}
    </Availability.Provider>
  );
}

export function BookingLink({ choice }: { choice?: BookingChoice }) {
  const { offer } = useContext(Availability);
  const price = offer?.slots.length ? offer.laborCents : choice?.available && choice.laborCents;
  if (!price || !Number.isSafeInteger(price) || price <= 0) return null;
  return <a href="#pick-a-time" className="button booking-link" data-crm="price">Pick a time <span>from {laborPrice(price)}, labor</span></a>;
}

export function BookingPanel() {
  const { offer, notice, change } = useContext(Availability);
  const [start, setStart] = useState("");
  const selector = useRef<HTMLSelectElement>(null);
  if (!offer?.slots.length) return notice ? <p role="alert">{notice}</p> : null;
  const selected = offer.slots.find(slot => slot.start === start);
  return (
    <section id="pick-a-time" className="shell estimate booking" aria-label="Pick a time">
      <div>
        <div className="eyebrow">Denver time</div>
        <div className="estimate-title">Pick a time</div>
        <strong>from {laborPrice(offer.laborCents)}, labor</strong>
        <p>Choose a preferred window. Tim will confirm the visit or contact you to arrange another time.</p>
      </div>
      <LeadForm label="Request this time" onConflict={(next, message) => {
        change?.(next, message);
        setStart("");
        selector.current?.focus();
      }}>
        <input type="hidden" name="intent" value="booking" />
        <input type="hidden" name="laborCents" value={offer.laborCents} />
        <input type="hidden" name="end" value={selected?.end ?? ""} />
        {notice && <div role="alert" className="wide">{notice}</div>}
        <label className="wide">Preferred time in Denver
          <select ref={selector} aria-describedby="chosen-time" name="start" required value={selected?.start ?? ""} onChange={event => setStart(event.target.value)}>
            <option value="" disabled>Choose an available window</option>
            {offer.slots.map(slot => <option value={slot.start} key={slot.start}>{slot.label}</option>)}
          </select>
        </label>
        <small id="chosen-time" className="wide" aria-live="polite">{selected?.label}</small>
        <label>Phone number<input name="contact" type="tel" required maxLength={25} autoComplete="tel" /></label>
        <label>How should we reply?
          <select name="reply" defaultValue="Call" required><option>Call</option><option>SMS</option></select>
        </label>
        <label className="wide">Service address and city
          <input name="address" required minLength={5} maxLength={250} autoComplete="street-address" />
        </label>
        <label>ZIP code<input name="zip" inputMode="numeric" pattern="[0-9]{5}" required maxLength={5} autoComplete="postal-code" /></label>
        <label>Name (optional)<input name="name" maxLength={100} /></label>
        <label className="wide">Project details (optional)<textarea name="message" rows={2} maxLength={4000} /></label>
      </LeadForm>
    </section>
  );
}
