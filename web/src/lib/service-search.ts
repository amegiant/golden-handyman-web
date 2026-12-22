import groups from "@/config/service-menu.json";

function normalize(value: string) {
  return value.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// The first entry in each menu group links to the overview. Its abbreviated
// menu label (e.g. "View overview") has no meaning outside that group.
const catalog = groups.flatMap(({ label, links }) => links.map((link, index) => ({
  href: link.href,
  label: index === 0 ? label : link.label,
  name: " " + normalize(index === 0 ? label : link.label),
  tokens: " " + normalize(`${index === 0 ? label : link.label} ${label} ${link.href}`),
})));

// People type a problem, not a service name. These words describe the problem
// or the wish, so they never exclude a service.
const filler = new Set(("a an and are at bad broke broken can change changed cracked damaged denver do drip dripping fix " +
  "fixed for from get hang hanging have help hire house home how i in install installed is it job leak leaking leaks leaky " +
  "loose me mount my need new of off old on one or please put remove repair replace replaced room running service services " +
  "small someone stuck that the to up want wont with work you your").split(" "));

// Everyday words on the left, words from the service names on the right.
const everyday: Record<string, string[]> = {
  alarm: ["smoke detector"], alarms: ["smoke detector"], anchor: ["anti tip"], apartment: ["rental"],
  art: ["picture"], assemble: ["assembly"], bbq: ["grill"], bike: ["gym"], bookcase: ["furniture"], bookshelf: ["furniture", "shelf"],
  cabinets: ["cabinet"], ceiling: ["drywall"], chair: ["furniture"], childproof: ["child lock"], clog: ["clog", "unclog"],
  clogged: ["clog", "unclog"], couch: ["sofa"], crack: ["drywall"], cracks: ["drywall"], crib: ["baby"], curtains: ["curtain"],
  demo: ["demolition"], doorknob: ["door handle"], floor: ["floor", "laminate"], floors: ["floor", "laminate"],
  frame: ["frame", "picture"], garbage: ["garbage", "debris"], hole: ["drywall"], holes: ["drywall"], junk: ["debris"],
  knob: ["handle"], knobs: ["handle"], lock: ["deadbolt", "lock"], locks: ["deadbolt", "lock"], molding: ["baseboard"],
  patch: ["drywall"], patio: ["deck", "gazebo"], pipe: ["drain"], pipes: ["drain"], plumber: ["plumbing"], shelves: ["shelf", "shelving"],
  sheetrock: ["drywall"], swing: ["playset"], table: ["table", "furniture"], tap: ["faucet"],
  television: ["tv"], tenant: ["rental"], trash: ["debris"], treadmill: ["gym"], trim: ["baseboard"], tub: ["bath"],
  wall: ["drywall", "wall", "mounting"], walls: ["drywall", "wall"], wire: ["cable"], wires: ["cable"],
};
const phrases: [RegExp, string][] = [
  [/\bshower heads?\b/g, "showerhead"], [/\bweather strip/g, "weatherstrip"], [/\bbase boards?\b/g, "baseboard"],
  [/\bwater filters?\b/g, "osmosis"], [/\bmail box\b/g, "mailbox"], [/\bbaby proof\w*/g, "childproof"], [/\bdry wall\b/g, "drywall"],
];

function meanings(word: string) {
  if (Object.hasOwn(everyday, word)) return everyday[word]!;
  return [word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word];
}

export function searchServices(query: string) {
  const typed = normalize(query.slice(0, 200));
  if (!typed) return [];
  const term = phrases.reduce((text, [from, to]) => text.replace(from, to), typed);
  const words = term.split(" ");
  const useful = words.filter(word => !filler.has(word));
  const wanted = (useful.length ? useful : words).map(meanings);
  const matches = new Map<string, { label: string; href: string; score: number; found: number }>();
  for (const { label, href, name, tokens } of catalog) {
    let found = 0;
    let score = name === " " + term ? 12 : name.startsWith(" " + term) ? 8 : name.includes(" " + term) ? 5 : 0;
    for (const options of wanted) {
      const best = Math.max(...options.map(option => name.startsWith(" " + option) ? 3 :
        name.includes(" " + option) ? 2 : tokens.includes(" " + option) ? 1 : 0));
      if (best) found++;
      score += best;
    }
    if (found && score > (matches.get(href)?.score ?? 0)) matches.set(href, { href, label, score, found });
  }
  // Prefer services that fit every word. If none does, show the closest ones.
  const results = [...matches.values()];
  const most = Math.max(0, ...results.map(match => match.found));
  return results.filter(match => match.found === most && (most === wanted.length || match.score > 1))
    .sort((a, b) => b.score - a.score);
}
