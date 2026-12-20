import Link from "next/link";
import { business } from "@/config/business";
import { PrivacyChoices } from "./PrivacyChoices";
import { Brand } from "./Brand";

export function Footer() {
  const { address, hours, email, name, phone, tel } = business;
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-columns">
          <div>
            <Brand />
            <p>Handyman help. Thoughtful home improvements.</p>
          </div>
          <div>
            <h2>Let’s talk about your project</h2>
            <a className="footer-phone" href={tel}>{phone}</a>
            <a href={`mailto:${email}`}>{email}</a>
            <Link href="/contact/" prefetch={false}>Request Service →</Link>
            <p>{hours.open}<br />{hours.closed}</p>
          </div>
          <div>
            <div className="business-address">
              <h2>Our Location</h2>
              <p>{address.street}<br />{address.city}, {address.state} {address.zip}</p>
              <p>Service at your property by arrangement. No walk-in office.</p>
            </div>
            <h2>Serving the Denver area</h2>
            <p>Denver · Centennial · Aurora · Lakewood · Boulder · Castle Rock and surrounding communities.</p>
            <Link href="/services/service-areas/" prefetch={false}>View service areas →</Link>
          </div>
        </div>
        <p><Link href="/blog/" prefetch={false}>Read our handyman tips →</Link></p>
        <div className="footer-legal">
          {`© ${new Date().getUTCFullYear()} ${name}. All rights reserved.`}
          <span className="legal-links">
            <Link href="/privacy/" prefetch={false}>Privacy Policy</Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms/" prefetch={false}>Terms of Service</Link>
          </span>
          <div className="enhance" data-privacy-root><PrivacyChoices /></div>
        </div>
      </div>
    </footer>
  );
}
