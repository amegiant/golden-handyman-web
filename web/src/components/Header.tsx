import Link from "next/link";
import { ContactActions } from "./ContactActions";
import serviceGroups from "@/config/service-menu.json";
import { Brand } from "./Brand";
import { HeaderControls } from "./HeaderControls";
import { ServiceSearch } from "./ServiceSearch";

function Services() {
  return (
    <details className="services-toggle" data-panel="services">
      <summary>Services <span aria-hidden="true">⌄</span></summary>
      <div className="service-menu">
        <Link href="/services/" prefetch={false}>All Services</Link>
        {serviceGroups.map(({ label, links }) => (
          <details key={label}>
            <summary>{label}</summary>
            <div>
              {links.map(link => <a href={link.href} key={link.href}>{link.label}</a>)}
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}

export function Header() {
  return (
    <HeaderControls>
      <div className="shell navigation">
        <Brand />
        <details className="menu-toggle" data-panel="menu">
          <summary aria-controls="main-navigation">Menu <span aria-hidden="true">☰</span></summary>
        </details>
        <nav id="main-navigation" aria-label="Main navigation">
          <Link href="/" prefetch={false}>Home</Link>
          <Link href="/about/" prefetch={false}>About Us</Link>
          <Services />
          <Link href="/services/service-areas/" prefetch={false}>Service Areas</Link>
          <Link href="/gallery/" prefetch={false}>Our Projects</Link>
          <Link href="/blog/" prefetch={false}>Blog</Link>
          <Link href="/partners/" prefetch={false}>Partners</Link>
          <Link href="/contact/" prefetch={false}>Contact Us</Link>
        </nav>
        <div className="enhance" data-search-root><ServiceSearch /></div>
        <ContactActions />
      </div>
    </HeaderControls>
  );
}
