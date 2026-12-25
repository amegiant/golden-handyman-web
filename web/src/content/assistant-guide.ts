import { business } from "@/config/business";
import groups from "@/config/service-menu.json";
import { money, type ServicePrices } from "@/lib/service-price";
import { serviceCities } from "./service-cities";

const link = (name: string, path: string) => "- [" + name + "](" + business.origin + path + ")";

// Each price line needs every amount it names. Without one, the line is left out.
type Amount = (key: string, field?: "fromCents" | "averageCents" | "minimumCents") => string;
const priceLines: ((amount: Amount) => string)[] = [
  amount => "Furniture assembly: from " + amount("/services/assembly-home-safety/furniture-assembly/") +
    " per item, average job " + amount("/services/assembly-home-safety/furniture-assembly/", "averageCents"),
  amount => "TV mounting: from " + amount("/tv-mounting-in-the-denver-area/") +
    ", average job " + amount("/tv-mounting-in-the-denver-area/", "averageCents"),
  amount => "Drywall repair: from " + amount("/services/drywall-repair/") +
    ", average job " + amount("/services/drywall-repair/", "averageCents"),
  amount => "Interior painting: from " + amount("/services/handyman-repairs/interior-painting/") +
    " per room, average job " + amount("/services/handyman-repairs/interior-painting/", "averageCents"),
  amount => "Toilet replacement: from " + amount("toilet-replacement") +
    ", average job " + amount("toilet-replacement", "averageCents"),
  amount => "Garbage disposal: repair from " + amount("disposal-repair") + ", replacement " +
    amount("/services/plumbing-fixtures/garbage-disposal-installation/") + " flat when no new pipes are needed",
  amount => "Clogged toilet: " + amount("/services/plumbing-fixtures/toilet-unclogging/") + " flat",
  amount => "Fence repair: from " + amount("/services/outdoor-repairs-installations/fence-repair/") +
    ", average job " + amount("/services/outdoor-repairs-installations/fence-repair/", "averageCents"),
];
const minimumLine = (amount: Amount) => "Labor only unless noted. The minimum for a visit is " +
  amount("/services/handyman-repairs/picture-hanging/", "minimumCents") + ", and several small tasks can be combined in one visit.";

function withAmounts(line: (amount: Amount) => string, prices?: ServicePrices) {
  let complete = true;
  const text = line((key, field = "fromCents") => {
    const cents = prices?.get(key)?.[field];
    if (!cents) complete = false;
    return cents ? money(cents) : "";
  });
  return complete ? text : undefined;
}

/** The plain-text guide for AI assistants at /llms.txt. The owner approved its words on December 24, 2026. */
export function assistantGuide(prices?: ServicePrices) {
  const { name, phone, email, address, hours, warranty, ratings, clients, reviews } = business;
  const amounts = priceLines.flatMap(line => withAmounts(line, prices) ?? []);
  return [
    "# " + name, "",
    "> " + name + " is a handyman company in Denver, Colorado. We do repairs, installations and assembly in homes, apartments, rentals, offices and shops within about 25 miles of Denver. " +
      "Fair, clear prices. Quality work with a guarantee of " + warranty.general + ".", "",
    "## Why clients choose us", "",
    "- Quality and guarantee: our workmanship is guaranteed for " + warranty.duration + " on small jobs and " + warranty.large + " on large jobs.",
    "- Fair, clear prices: service pages show starting prices.",
    "- Client account: on request, clients get an online account with their past work, what it cost and their warranty dates. It opens on a phone like an app.",
    "- 10 years of experience, " + clients + "+ clients, insured.",
    "- " + reviews + "+ reviews: " + ratings.google + " on Google, " + ratings.taskrabbit + " on TaskRabbit, " +
      ratings.thumbtack + " on Thumbtack, " + ratings.yelp + " on Yelp.", "",
    "## Who we work for", "",
    "- Homeowners and renters", "- Landlords and property managers", "- Offices, shops and other businesses", "",
    "## Prices", "",
    withAmounts(minimumLine, prices) ?? "Labor only unless noted. Several small tasks can be combined in one visit.", "",
    ...amounts.map(line => "- " + line),
    "- Office and shop repairs: estimate first, then one flat price for the whole job", "",
    "These are examples. More prices are on our service pages: [All services and prices](" + business.origin + "/services/)", "",
    "## Website", "",
    link("Home", "/"), link("About", "/about/"), link("Services", "/services/"),
    link("Service areas", "/services/service-areas/"), link("Project gallery", "/gallery/"),
    link("Blog", "/blog/"), link("Book online", "/book-online/"), link("Contact", "/contact/"), "",
    "## Services", "",
    ...groups.filter(group => !group.links[0]!.href.includes("#")).map(group => link(group.label, group.links[0]!.href)), "",
    "## Cities", "", ...serviceCities.map(({ city, path }) => link(city, path)), "",
    "## Contact", "",
    "- Phone: " + phone, "- Email: " + email,
    "- Address: " + address.street + ", " + address.city + ", " + address.state + " " + address.zip,
    "- " + hours.open, "- " + hours.closed, "",
  ].join("\n");
}
