import rules from "../../redirects.json";

type Targets = Record<string, string | null>;

// A string is a same-origin 301. Only explicit WordPress retirements get 410.
// null means 404 and undefined passes through to the normal site router.
export function legacyTarget({ pathname, searchParams }: Pick<URL, "pathname" | "searchParams">) {
  if (rules.gone.includes(pathname)) return 410 as const;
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
