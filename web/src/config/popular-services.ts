import type { PageLink } from "@/content/types";

// The jobs people ask for most, in their words. The Services menu and the home
// page share these two lists: half small jobs and half bigger projects.
export const smallJobs: PageLink[] = [
  { href: "/tv-mounting-in-the-denver-area/", label: "TV mounting" },
  { href: "/services/assembly-home-safety/furniture-assembly/", label: "Furniture assembly" },
  { href: "/services/drywall-repair/", label: "Drywall repair" },
  { href: "/services/plumbing-fixtures/faucet-replacement/", label: "Faucets" },
  { href: "/services/plumbing-fixtures/toilet-repair-replacement/", label: "Toilets" },
  { href: "/services/plumbing-fixtures/garbage-disposal-installation/", label: "Garbage disposals" },
  { href: "/services/doors-window-screens/sticking-door-adjustment/", label: "Doors that stick" },
  { href: "/services/handyman-repairs/shelf-installation/", label: "Shelves" },
];

export const bigJobs: PageLink[] = [
  { href: "/services/handyman-repairs/interior-painting/", label: "Interior painting" },
  { href: "/services/outdoor-repairs-installations/deck-repair-painting-staining/", label: "Deck repair and staining" },
  { href: "/services/handyman-repairs/laminate-lvp-installation/", label: "Flooring" },
  { href: "/services/outdoor-repairs-installations/fence-repair/", label: "Fence repair" },
  { href: "/services/renovation-property-improvements/office-renovation/", label: "Office renovation" },
  { href: "/services/property-maintenance/rental-turnover-repairs/", label: "Rental turnover" },
  { href: "/services/property-maintenance/recurring-property-maintenance/", label: "Property maintenance" },
  { href: "/handyman-denver/", label: "General handyman" },
];
