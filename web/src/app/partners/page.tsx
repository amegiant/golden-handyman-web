import Image from "next/image";
import { AuxiliaryNavigation } from "@/components/PageSeo";
import type { Metadata } from "next";
import { business } from "@/config/business";
import { editorSource, partnerSource } from "@/content/editor-source";
import { publicPartners } from "@/content/partners";
import { PartnerForm } from "@/components/PartnerForm";
import "./partners.css";

const url = business.origin + "/partners/";
const { title, description, h1, faq, modified } = editorSource(partnerSource.path);

export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, type: "website", url, siteName: business.name },
};

export default function Partners() {
  const partners = publicPartners();
  return (
    <div className="migrated partners" data-template="partners">
      <AuxiliaryNavigation path="/partners/" title={h1!} description={description} faq={faq} modified={modified} />
      <section className="shell partners-intro">
        <div className="eyebrow">{business.name} · Denver area</div>
        <h1>{h1 === partnerSource.h1 ? <>Our <em>partners</em></> : h1}</h1>
        {partners.length ? (
          <ul className="partner-list">
            {partners.map(partner => (
              <li key={partner.href}>
                {partner.logo && <Image src={partner.logo} width={184} height={80} alt="" unoptimized />}
                <h2>{partner.name}</h2>
                <p>{partner.description}</p>
                <a href={partner.href} target="_blank" rel={partner.reciprocal ? "external noreferrer sponsored nofollow" : "external noreferrer"}
                  aria-label={partner.quoteLink ? `Get a quote from ${partner.name}` : undefined}>
                  {partner.quoteLink ? "Get a quote" : `Visit ${partner.name}`} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="lead">Do you work with homes, rentals or offices around Denver? We’d like to hear from you.</p>}
      </section>
      {faq.length > 0 && <section className="shell">
        <h2>Frequently asked questions</h2>
        {faq.map(({ question, answer }) => <div key={question}><h3>{question}</h3><p>{answer}</p></div>)}
      </section>}
      <section className="shell estimate" aria-labelledby="partner-heading">
        <div>
          <div className="eyebrow">Partnership inquiries</div>
          <h2 id="partner-heading">Become a partner</h2>
          <p>Are you a real estate agent, property manager, tradesperson or supplier in the Denver area? Tell us about your work and how you’d like to work together.</p>
          <p>We’ll reply by email. Please leave out client names and property addresses.</p>
        </div>
        <div className="enhance" data-partner-root><PartnerForm /></div>
      </section>
    </div>
  );
}
