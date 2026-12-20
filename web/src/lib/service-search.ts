import groups from "@/config/service-menu.json";

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// The first entry in each menu group links to the overview. Its abbreviated
// menu label (e.g. "View overview") has no meaning outside that group.
const catalog = groups.flatMap(({ label, links }) => links.map((link, index) => ({
  href: link.href,
  label: index === 0 ? label : link.label,
  name: normalize(index === 0 ? label : link.label),
  tokens: normalize(`${index === 0 ? label : link.label} ${label} ${link.href}`),
})));

export function searchServices(query: string) {
  const term = normalize(query.slice(0, 200));
  if (!term) return [];
  const words = term.split(" ");
  const matches = new Map<string, { label: string; href: string; score: number }>();
  for (const { label, href, name, tokens } of catalog) {
    if (!words.every(word => tokens.includes(word))) continue;
    const score = name === term ? 4 : name.startsWith(term) ? 3 : name.includes(term) ? 2 : 1;
    if ((matches.get(href)?.score ?? 0) < score) matches.set(href, { href, label, score });
  }
  return [...matches.values()].sort((a, b) => b.score - a.score);
}
