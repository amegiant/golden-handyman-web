import { features } from "@/config/features";
import type { PageLink } from "@/content/types";

// No sources are wired in this migration. The original navigation and
// existing editorial links remain in the page body.
export function RelatedLinks({ links = [] }: { links?: readonly PageLink[] }) {
  if (!features.automaticRelatedLinks || links.length === 0) return null;
  return (
    <nav className="shell" aria-label="Related services and nearby cities">
      {links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
    </nav>
  );
}
