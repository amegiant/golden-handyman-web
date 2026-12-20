import Image from "next/image";
import type { Metadata } from "next";
import { business } from "@/config/business";
import { publicPartners } from "@/content/partners";
import { PartnerForm } from "@/components/PartnerForm";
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebPage", "@id": url, url, name: title, description,
      }).replaceAll("<", "\\u003c") }} />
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
        <div className="enhance" data-partner-root><PartnerForm /></div>
      </section>
    </div>
  );
}
