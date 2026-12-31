import { load } from "cheerio";
import { expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage, paths } from "@/content/pages";
import { expandContacts, renderMarkdown } from "@/content/public-html";
import { pageGraph } from "@/content/schema";

function copy(path: string) {
  return load(renderMarkdown(getPage(path)!.body)).text().replace(/\s+/g, " ");
}

it("shows ten years on About and keeps the client count, insurance and hours", () => {
  const about = copy("/about/");
  expect(about).toContain("10 years of experience");
  // The owner speaks about a company and does not name the number of people.
  expect(about).toContain("Tim Golden Hands is a handyman company in Denver.");
  expect(about).not.toMatch(/\bthree\b/i);
  expect(about).not.toMatch(/\b(?:7|seven) years of experience\b/i);
  expect(about).toContain("Over 8,000 satisfied clients");
  expect(about).toContain("We carry business liability insurance.");
  // The policy covers the business, never the customer's own property.
  expect(about).not.toMatch(/property is (?:fully )?insured/i);
  expect(about).toContain("Open Monday–Saturday 8:30 AM–9:00 PM");
  expect(business.trust).toContain("10 years of experience");
  expect(business.hours.schema).toBe("Mo-Sa 08:30-21:00");
  expect(copy("/privacy/")).toContain("up to 7 years");
});

it("introduces each person on About by name and role, in the order the owner gave", () => {
  const $ = load(renderMarkdown(getPage("/about/")!.body));
  const people = $(".gh-about-people article").toArray().map(el => [$(el).find("h3").text(), $(el).find(".person-role").text()]);
  expect(people).toEqual([["Tim", "Owner and lead handyman"], ["Alex", "Lead painter"], ["Vasil", "Handyman"]]);
  const about = copy("/about/");
  expect(about).toContain("helped more than 8,000 clients");
  expect(about).toContain("painting professionally for 7 years");
  expect(about).not.toMatch(/agree on the (?:work and the )?price/i);
});

it.each([["/privacy/", 3], ["/terms/", 2]] as const)(
  "uses the approved company inbox at every contact on %s",
  (path, count) => {
    const addresses = copy(path).match(/[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi);
    expect(addresses).toEqual(Array(count).fill("timgoldenhandsllc@gmail.com"));
  },
);

it("names the longest guarantee on general pages, both terms in the Denver FAQ and the small-job term on service pages", () => {
  expect(business.trust).toContain("Workmanship guarantee of up to 1 year");
  const coverage = paths.filter(path => {
    const source = expandContacts(getPage(path)!.body);
    expect(source, path).not.toMatch(/30-day (workmanship |quality )?guarantee/i);
    return source.includes("30 to 180 days");
  });
  // 19 store pages, TV, the Denver FAQ and the warranty page.
  expect(coverage).toHaveLength(22);
  for (const path of ["/about/", "/handyman-denver/"]) expect(copy(path)).toContain("for up to 1 year, depending on the job.");
  expect(copy("/handyman-denver/")).toContain("30 to 180 days for small jobs and 180 days to 1 year for large ones");
  expect(copy("/tv-mounting-in-the-denver-area/")).toContain("30 to 180 days");
  expect(copy("/tv-mounting-in-the-denver-area/")).toContain("up to 180 days");
  expect(copy("/privacy/")).toContain("normally within 30 days");
});

it("keeps the search listings and the Contact and service wording from before December 21, and the home wording of December 30, as the owner asked", () => {
  for (const [path, title, words] of [
    ["/", "Handyman Services in Denver, CO | Tim Golden Hands", "Looking for a handyman in Denver? We patch drywall, mount TVs"],
    ["/handyman-denver/", "Denver Handyman Services | Home, Rental & Office Repairs", "Handyman"],
    ["/services/", "Denver Handyman Services | Tim Golden Hands", "Handyman"],
    ["/contact/", "Contact Tim Golden Hands | Denver Handyman", "Before you contact Tim Golden Hands"],
    ["/services/drywall-repair/", "Drywall Repair & Patching in Denver, CO | Tim Golden Hands", "Old mounting holes, dents and larger damaged areas"],
  ] as const) {
    expect(getPage(path)!.title).toBe(title);
    expect(copy(path)).toContain(words);
  }
});

it("shows the three home texts that the owner approved on December 30, 2026", () => {
  const home = copy("/");
  for (const words of [
    "Looking for a handyman in Denver? We patch drywall, mount TVs, assemble furniture and handle repairs in homes, rentals, offices and shops. Send photos or a list of jobs for an estimate.",
    "Handyman services for Denver area homes and businesses",
    "Tim Golden Hands is a Denver handyman company with 10 years of experience and 8,000+ clients. Our workmanship is guaranteed for up to 1 year, depending on the job.",
  ]) expect(home.split(words)).toHaveLength(2);
  expect(home).not.toContain("Meaningful improvements");
  expect(getPage("/")!.heading).toBe("Handyman Services in Denver");
});

it("offers a contract for regular maintenance next to individual visits", () => {
  expect(copy("/about/")).toContain("pay for one project, or set up a contract for regular maintenance");
  expect(copy("/services/property-maintenance/"))
    .toContain("book an individual visit for agreed tasks, or set up a contract for regular maintenance");
  const service = getPage("/services/property-maintenance/recurring-property-maintenance/")!;
  expect(copy(service.path)).toContain("Do you offer a contract for regular maintenance? Yes.");
  expect(JSON.stringify(pageGraph(service))).toContain("Do you offer a contract for regular maintenance?");
  for (const path of paths) {
    expect(copy(path), path).not.toMatch(
      /(?:rather than|not|no) an? (?:subscription|monthly|general building-maintenance contract)|no subscription|without an ongoing commitment/i);
  }
});

it("uses one set of ratings in copy and structured data, with no visible links to the other profiles", () => {
  const { google, taskrabbit, thumbtack, yelp } = business.ratings;
  expect(copy("/")).toContain(google + " on Google");
  expect(copy("/about/")).toContain(`more than ${business.reviews} reviews. Customers rate us ${google} on Google, ` +
    `${taskrabbit} on TaskRabbit, ${thumbtack} on Thumbtack and ${yelp} on Yelp`);
  for (const path of paths) {
    const page = getPage(path)!;
    expect(page.body, path).not.toMatch(/href="https?:\/\/(?:www\.)?(?:yelp|thumbtack|taskrabbit)\.com/);
    const company = pageGraph(page)["@graph"].filter(node => node.sameAs);
    expect(company, path).toHaveLength(1);
    expect(company[0]!.sameAs).toEqual(business.profiles);
  }
});

it("names one $140 minimum on every TV mounting page", () => {
  const pages = paths.filter(path => path.startsWith("/tv-mounting-in-the-denver-area/"));
  expect(pages).toHaveLength(6);
  for (const path of pages) {
    expect(copy(path)).toContain("$140 per order");
    expect(JSON.stringify(getPage(path)), path).not.toContain("$138");
  }
});
