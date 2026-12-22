import Link from "next/link";
import { ContactActions } from "./ContactActions";
import { bigJobs, smallJobs } from "@/config/popular-services";
import serviceGroups from "@/config/service-menu.json";
import type { PageLink } from "@/content/types";
import { Brand } from "./Brand";
import { HeaderControls } from "./HeaderControls";
import { ServiceSearch } from "./ServiceSearch";

function Jobs({ title, links, tone }: { title: string; links: PageLink[]; tone: string }) {
  return (
    <div className={"menu-jobs " + tone}>
      <strong>{title}</strong>
      <ul>{links.map(({ href, label }) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
    </div>
  );
}

// Common jobs first, half small and half big. The full list by type stays one step away.
function Services() {
  return (
    <details className="services-toggle" data-panel="services">
      <summary>Services <span aria-hidden="true">⌄</span></summary>
      <div className="service-menu">
        <Jobs title="Small jobs" links={smallJobs} tone="menu-small" />
        <Jobs title="Bigger projects" links={bigJobs} tone="menu-big" />
        <div className="menu-all">
          <Link href="/services/" prefetch={false}>All services</Link>
          {serviceGroups.map(({ label, links }) => (
            <details key={label}>
              <summary>{label}</summary>
              <div>
                {links.map(link => <a href={link.href} key={link.href}>{link.label}</a>)}
              </div>
            </details>
          ))}
        </div>
      </div>
    </details>
  );
}

export function Header() {
  return (
    <HeaderControls>
      <div className="shell navigation">
        <Brand eager />
        <details className="menu-toggle" data-panel="menu">
          <summary aria-controls="main-navigation">Menu <span aria-hidden="true">☰</span></summary>
        </details>
        <nav id="main-navigation" aria-label="Main navigation">
          <Link href="/" prefetch={false}>Home</Link>
          <Services />
          <Link href="/services/service-areas/" prefetch={false}>Service Areas</Link>
          <Link href="/gallery/" prefetch={false}>Our Projects</Link>
          <Link href="/about/" prefetch={false}>About Us</Link>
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
