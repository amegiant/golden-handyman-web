import type { CheerioAPI } from "cheerio";
import { iconMarkup, type IconName } from "../config/icons.ts";
import type { SitePage } from "./types.ts";

// The first match wins. Rules read the last part of the address, so a page
// added in the CRM gets a fitting icon without any extra field.
const jobs: [RegExp, IconName][] = [
  [/^renovation-/, "house"],
  [/outdoor/, "fence"],
  [/^doors-/, "door-open"],
  [/office-renovation/, "building-2"],
  [/cable|soundbar/, "cable"],
  [/mantel|shelf|shelving/, "shelf"],
  [/^tv-|-tv-/, "tv"],
  [/picture/, "image"],
  [/mirror/, "mirror-rectangular"],
  [/curtain/, "curtain"],
  [/blind/, "blinds"],
  [/drywall|wall-texture|wall-finish/, "trowel"],
  [/^deck-/, "deck"],
  [/fence-painting/, "paintbrush-vertical"],
  [/paint/, "paint-roller"],
  [/baseboard/, "ruler-dimension-line"],
  [/laminate|flooring/, "layers"],
  [/caulking|accessory|towel/, "bath"],
  [/hinge|handle/, "screwdriver"],
  [/deadbolt|child-lock/, "lock-keyhole"],
  [/screen/, "grid-3x3"],
  [/interior-door|sticking/, "door-open"],
  [/drafty|weather/, "wind"],
  [/door/, "door-closed"],
  [/faucet|^plumbing/, "faucet"],
  [/toilet/, "toilet"],
  [/disposal/, "trash-2"],
  [/shower/, "shower-head"],
  [/drain|clog/, "droplets"],
  [/vanity/, "vanity"],
  [/bidet/, "droplet"],
  [/osmosis/, "glass-water"],
  [/dishwasher/, "dishwasher"],
  [/hood/, "hood"],
  [/microwave/, "microwave"],
  [/^kitchen|cabinet/, "cabinet"],
  [/christmas/, "christmas-tree"],
  [/fence|gate/, "fence"],
  [/mailbox/, "mailbox"],
  [/house-number/, "hash"],
  [/debris/, "hand-truck"],
  [/demolition/, "hammer"],
  [/turnover/, "key-round"],
  [/office-shop/, "store"],
  [/maintenance/, "calendar-check"],
  [/murphy/, "bed-single"],
  [/bed-/, "bed-double"],
  [/office-depot|desk/, "lamp-desk"],
  [/dresser/, "dresser"],
  [/wardrobe|pax/, "wardrobe"],
  [/closet/, "hanger"],
  [/baby/, "baby"],
  [/sofa/, "sofa"],
  [/garage/, "warehouse"],
  [/basketball/, "basketball"],
  [/gym|sport/, "dumbbell"],
  [/game/, "dices"],
  [/grill/, "grill"],
  [/trampoline/, "trampoline"],
  [/gazebo|pergola/, "gazebo"],
  [/playset/, "slide"],
  [/shed/, "shed"],
  [/anchoring/, "anchor"],
  [/smoke/, "alarm-smoke"],
  [/assembly/, "armchair"],
];

export function serviceIcon(path: string): IconName {
  const name = path.split("/").filter(Boolean).at(-1) ?? "";
  return jobs.find(([pattern]) => pattern.test(name))?.[1] ?? "wrench";
}

const topics: [RegExp, IconName][] = [
  [/\bwhich service\b/i, "circle-question-mark"],
  [/\b(?:costs?|prices?|priced|pricing|charged?|fees?|rates|minimum|pay|quote|\$\d+)\b|\$\d/i, "badge-dollar-sign"],
  [/\b(?:which|what) areas\b|\b(?:neighborhoods?|travel|ZIP|address|city limits|cover all|serve)\b/i, "map-pin"],
  [/\b(?:HOA|permits?|approval|approve|permissions?|landlord|lease|rules?)\b/i, "file-check"],
  [/\b(?:guarantee|warranty|insured|insurance|licensed)\b/i, "shield-check"],
  [/\b(?:missing|parts|hardware)\b|\bpart\b(?! of)/i, "package-open"],
  [/\b(?:buy|purchase|order|choose|chosen|selected)\b/i, "shopping-cart"],
  [/\b(?:materials?|supply|supplies|provide)\b/i, "package"],
  [/\b(?:several|multiple|both|combined?|mixed|together|more than one|other small jobs|a list|whole list)\b|same (?:visit|job|appointment)/i, "list-checks"],
  [/\b(?:photo\w*|request|estimate|send|share|details|information|describe)\b/i, "camera"],
  [/\b(?:dust|clean|cleaning|mess)\b/i, "broom"],
  [/\b(?:debris|haul\w*|disposal included|removal|packaging)\b|\btak(?:e|ing) .*(?:away|the old)|\bremov(?:e|ing) .*\bold\b/i, "trash-2"],
  [/\b(?:boxes|cartons?|unpack|deliver\w*|arrives?|shipment)\b/i, "package-open"],
  [/\b(?:paint\w*|colou?r|stain\w*|primer|refinish|coatings?|touch-up)\b/i, "paint-roller"],
  [/\b(?:damp|leak\w*|water|moisture|drip\w*|drains?|sealant)\b/i, "droplets"],
  [/\b(?:cables?|wiring|cords?|outlet|electrical|power\w*|battery)\b/i, "plug"],
  [/\b(?:how long|how often|how soon|time|hours?|one day|one visit|again)\b/i, "clock"],
  [/^when\b|\b(?:book(?:ed|ing)?|appointments?|scheduled?|monthly|contract|emergency|visit)\b/i, "calendar-check"],
  [/\b(?:heavy|weight|hold|support|safe|tip|restraint|anchor(?:ed|ing))\b/i, "weight"],
  [/\b(?:brick|stone|concrete|plaster|tiled?|studs?|drill\w*|holes?|anchors?)\b/i, "drill"],
  [/\b(?:homes?|house|condos?|apartments?|townhomes?|buildings?|property|rentals?|offices?|business\w*)\b/i, "house"],
  [/\b(?:reused?|re-?assembled?|old|existing|used|previous)\b/i, "refresh-cw"],
  [/\b(?:measure\w*|sizes?|fits?|space|gap|height|high|wider|larger|dimensions|flush|room should)\b/i, "ruler-dimension-line"],
  [/\b(?:replac\w*|repair\w*|fix|adjust\w*|remov\w*|damage\w*|stick\w*|rub\w*|latch)\b/i, "wrench"],
  [/\b(?:install\w*|mount\w*|assembl\w*|hang|attach\w*|build|built|finish\w*|start\w*|unfinished)\b/i, "screwdriver"],
  [/\b(?:prepar\w*|ready|should)\b/i, "list-checks"],
  [/\b(?:mov(?:e|ing)|upstairs|downstairs)\b/i, "hand-truck"],
  [/\b(?:includ\w*|covers?|covered)\b/i, "circle-check"],
];

export function questionIcon(question: string): IconName {
  return topics.find(([pattern]) => pattern.test(question))?.[1] ?? "circle-question-mark";
}

const stages: [RegExp, IconName][] = [
  [/^(?:send|tell|share|describe|we reply)\b/i, "mail"],
  [/^we look\b/i, "camera"],
  [/\bprice|\bquote/i, "badge-dollar-sign"],
  [/\breview/i, "list-checks"],
  [/\b(?:time|visit|schedule|day)\b/i, "calendar-check"],
];

const cards: [RegExp, IconName][] = [
  [/parking|access|address/i, "map-pin"],
  [/deliver|installed/i, "package"],
  [/describe|problem|result/i, "camera"],
  [/exterior|property/i, "house"],
];

const facts: [RegExp, IconName][] = [
  [/hours/i, "clock"],
  [/email/i, "mail"],
  [/address|\bZIP\b/i, "map-pin"],
  [/photo|close-up/i, "camera"],
  [/model|link|install/i, "package"],
];

const pick = (rules: [RegExp, IconName][], text: string, other: IconName) =>
  rules.find(([pattern]) => pattern.test(text))?.[1] ?? other;

const round = (name: IconName) => `<span class="round-icon">${iconMarkup(name)}</span>`;

// The content files keep plain text. Icons join the lists, cards and questions only when a page
// is shown, so a page edited in the CRM gets them too. Service pages place their own in ServicePage.
export function placeIcons($: CheerioAPI, page: SitePage) {
  const lead = (selector: string, choose: (link: string, text: string) => IconName) => {
    $(selector).each((_, el) => {
      const item = $(el);
      item.prepend(round(choose(item.find("a").attr("href") ?? item.attr("href") ?? "", item.text().trim())));
    });
  };
  const steps = (list: string) => {
    $(list).addClass("icon-steps").children("li").each((_, el) => {
      const text = $(el).text().trim();
      $(el).wrapInner("<div></div>").prepend(round(pick(stages, text, "hammer")));
    });
  };
  if (page.kind === "home") {
    $(".gh-process-grid > article > span").each((i, el) => {
      $(el).addClass("round-icon").html(iconMarkup((["mail", "badge-dollar-sign", "hammer"] as const)[i] ?? "hammer"));
    });
    lead(".home-guides li", serviceIcon);
  }
  if (page.kind === "directory") lead(".gh-hub-group > ul a", serviceIcon);
  if (page.kind === "areas") {
    lead(".gh-area-group", () => "map-pin");
    $(".gh-coverage-main > ul").addClass("icon-list").children("li").wrapInner("<div></div>");
    lead(".gh-coverage-main > ul > li", serviceIcon);
  }
  if (page.kind === "contact") {
    lead(".contact-facts > div", (_, text) => pick(facts, text, "mail"));
    steps(".gh-prose > ol");
    $(".gh-prose > ul").addClass("icon-list").children("li").wrapInner("<div></div>");
    lead(".gh-prose > ul > li", (_, text) => pick(facts, text, "house"));
  }
  if (page.kind === "blog" || page.kind === "category") {
    $(".entry-list-item .entry-content-wrap").each((_, el) => {
      $(el).prepend(round(serviceIcon($(el).find(".entry-title a").attr("href") ?? "")));
    });
  }
  if (page.kind === "city") {
    lead(".gh-city-svc > li", serviceIcon);
    lead("article:has(> h3):not(:has(svg))", (link, text) => link ? serviceIcon(link) : pick(cards, text, "list-checks"));
    $("h2").filter((_, el) => /^How booking works/i.test($(el).text())).next("ol").addClass("icon-steps");
    steps("ol.icon-steps");
    $("details > summary").wrapInner("<span></span>").each((_, el) => {
      const text = $(el).text().trim();
      const link = $(el).parent().find("a").attr("href") ?? "";
      const group = serviceIcon("/" + text.toLowerCase().replaceAll(" ", "-") + "/");
      $(el).prepend(round(text.endsWith("?") ? questionIcon(text) : group === "wrench" ? serviceIcon(link) : group));
    });
  }
}
