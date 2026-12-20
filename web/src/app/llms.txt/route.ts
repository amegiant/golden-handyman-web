import { business } from "@/config/business";
import groups from "@/config/service-menu.json";
import { getPage, paths } from "@/content/pages";

export const dynamic = "force-static";

const link = (name: string, path: string) => "- [" + name + "](" + business.origin + path + ")";

export function GET() {
  const cities = paths.flatMap(path => {
    if (!path.startsWith("/handyman-") && !path.startsWith("/services/service-areas/")) return [];
    const page = getPage(path);
    return page?.kind === "city" && page.city ? [link(page.city, path)] : [];
  }).sort();
  const { name, phone, email, address, hours } = business;
  const lines = [
    "# " + name, "",
    "> Handyman services in Denver, Colorado, and the surrounding service areas.", "",
    "## Website", "",
    link("Home", "/"), link("About", "/about/"), link("Services", "/services/"),
    link("Service areas", "/services/service-areas/"), link("Project gallery", "/gallery/"),
    link("Blog", "/blog/"), link("Book online", "/book-online/"), link("Contact", "/contact/"), "",
    "## Services", "",
    ...groups.filter(group => !group.links[0]!.href.includes("#")).map(group => link(group.label, group.links[0]!.href)), "",
    "## Cities", "", ...cities, "",
    "## Contact", "",
    "- " + phone, "- " + email, "- " + address.street + ", " + address.city + ", " + address.state + " " + address.zip,
    "- " + hours.open, "- " + hours.closed, "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
