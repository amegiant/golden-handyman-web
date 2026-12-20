import Image from "next/image";
import type { Metadata } from "next";
import { business } from "@/config/business";
import { publicPartners } from "@/content/partners";
import { LeadForm } from "@/components/LeadForm";
import "./partners.css";

const url = business.origin + "/partners/";
const title = "Partners | " + business.name;
const description = "Partnership inquiries for real estate agents, property managers, trades and suppliers in the Denver area.";

export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, type: "website", url, siteName: business.name },
};

export default function Partners() {
  const partners = publicPartners();
  return (
    <div className="migrated partners" data-template="partners">
      <section className="shell partners-intro">
        <div className="eyebrow">{business.name} · Denver area</div>
        <h1>Our <em>partners</em></h1>
        {partners.length ? (
          <ul className="partner-list">
            {partners.map(partner => (
              <li key={partner.href}>
                {partner.logo && <Image src={partner.logo} width={184} height={80} alt="" unoptimized />}
                <h2>{partner.name}</h2>
                <p>{partner.description}</p>
                <a href={partner.href} rel="external noreferrer">Visit {partner.name} <span aria-hidden="true">↗</span></a>
              </li>
            ))}
          </ul>
        ) : <p className="lead">No partner profiles are published yet.</p>}
      </section>
      <section className="shell estimate" aria-labelledby="partner-heading">
        <div>
          <div className="eyebrow">Partnership inquiries</div>
          <h2 id="partner-heading">Become a partner</h2>
          <p>Are you a real estate agent, property manager, tradesperson or supplier in the Denver area? Tell us about your work and how you’d like to work together.</p>
          <p>Please leave out client names and property addresses.</p>
        </div>
        <LeadForm label="Send partnership request" partner>
          <input type="hidden" name="intent" value="partner" />
          <label className="wide">Company<input name="company" autoComplete="organization" maxLength={120} required /></label>
          <label>Phone or email<input name="contact" maxLength={254} required /></label>
          <label>How should we reply?
            <select name="reply" defaultValue="" required>
              <option value="" disabled>Select a reply method</option>
              <option>Call</option><option>SMS</option><option>Email</option>
            </select>
          </label>
          <label className="wide">What does your company do?
            <textarea name="message" rows={3} maxLength={1500} required />
          </label>
          <label className="wide">How many properties do you manage?
            <input type="number" name="properties" inputMode="numeric" min={0} max={9999999} step={1} required />
            <small>Enter 0 if you don’t manage properties.</small>
          </label>
        </LeadForm>
      </section>
    </div>
  );
}
