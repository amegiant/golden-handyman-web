import { getPage, paths } from "./pages";

/** Every city that has its own page, in alphabetical order. */
export const serviceCities = paths.flatMap(path => {
  if (!path.startsWith("/handyman-") && !path.startsWith("/services/service-areas/")) return [];
  const page = getPage(path);
  return page?.kind === "city" && page.city ? [{ city: page.city, path }] : [];
}).sort((a, b) => a.city.localeCompare(b.city, "en"));
