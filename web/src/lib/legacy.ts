import rules from "../../redirects.json";

type Targets = Record<string, string | null>;

// A string is a permanent same-origin destination, null means not found, and
// undefined passes through to the site's normal route (including real 404s).
export function legacyTarget({ pathname, searchParams }: Pick<URL, "pathname" | "searchParams">) {
  if (Object.hasOwn(rules.paths, pathname)) return (rules.paths as Targets)[pathname];
  if (pathname !== "/" && pathname !== "/index.php") return;

  for (const key of ["p", "page_id", "cat"] as const) {
    const id = searchParams.get(key);
    if (id && /^[1-9]\d*$/.test(id)) {
      const table: Targets = key === "cat" ? rules.categories : rules.posts;
      return table[id] ?? null;
    }
  }
  const feed = searchParams.get("feed");
  if (feed && Object.hasOwn(rules.feeds, feed)) return (rules.feeds as Targets)[feed];
  if (searchParams.get("paged") === "2") return "/blog/";
  if (searchParams.has("s")) return "/search/?" + new URLSearchParams({ q: (searchParams.get("s") ?? "").slice(0, 200) });
  if (pathname === "/index.php") return "/";
}
