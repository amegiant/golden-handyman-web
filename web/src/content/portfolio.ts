import type { SitePage } from "./types";
import type { VisiblePicture } from "@/server/photos/image";
import { photoAddress, type PageEdits } from "./page-edits.ts";

export type ProjectPhoto = {
  src: string;
  category: string;
  caption: string;
  alt: string;
  position?: string;
  id?: string;
  source?: VisiblePicture["source"] | "edit";
};

function shot(file: string, category: string, caption: string, alt: string, position?: string, id?: string): ProjectPhoto {
  return { src: "/media/" + file + ".webp", category, caption, alt, position, id };
}

// One approved original per view. The crop is for the grid only.
const work = {
  pergola: shot("white-patio-pergola",
    "Gazebos & pergolas", "White pergola", "White pergola over a paved patio with stone edging", "50% 51%"),
  mantelTV: shot("denver-tv-mantel-floating-shelves-mounting-portfolio-v2-768x1019",
    "TV mounting", "TV & floating shelves", "Television above a mantel with floating shelves on either side", "50% 45%"),
  hall: shot("herringbone-hall-floor",
    "Flooring", "Herringbone hallway", "Oak-toned herringbone pattern running down a hallway"),
  cornerDesk: shot("desk-detail",
    "Desks", "Corner desk", "Black corner desktop with a raised shelf and drawers", "25% 50%"),
  posters: shot("IMG_7043-768x576",
    "Picture hanging", "Gallery wall", "Two aligned rows of framed concert posters", "50% 49%"),
  playset: shot("wooden-swing-set-assembly",
    "Playsets", "Wooden playset assembly", "Wooden playset with two yellow swings, a canopy and a green slide during assembly", "50% 58%"),
  gazebo: shot("screened-hardtop-gazebo",
    "Gazebos & pergolas", "Screened gazebo", "Hardtop gazebo with mesh curtains on a concrete patio", "50% 70%"),
  projector: shot("brick-wall-projector-screen",
    "Projector screens", "Projection screen", "Roll-down projection screen in front of an exposed brick wall"),
  climber: shot("backyard-climbing-wall",
    "Playsets", "Backyard climber", "Freestanding backyard climbing structure with yellow handholds and a rope ladder", "50% 56%"),
  fenceRun: shot("white-privacy-fence-panels",
    "Fences", "Privacy fence panels", "White fence panels running along a shaded side yard", "50% 48%"),
  sofaMirror: shot("wide-mirror-over-sofa",
    "Mirrors", "Mirror above a sofa", "Wide beveled mirror mounted horizontally above a black sofa", "50% 42%"),
  sofaArt: shot("three-prints-over-sofa",
    "Picture hanging", "Three prints in a row", "Three square prints hung side by side over a white sofa", "50% 43%"),
  closet: shot("wire-closet-shelves-and-rod",
    "Closets", "Wire closet system", "Closet with wire shelves on both sides of a central hanging rod", "50% 25%"),
  darkTV: shot("tv-dark-feature-wall-web-portfolio-v2-768x1024",
    "TV mounting", "Stone-look TV wall", "Screen mounted over an electric fireplace on a dark feature wall", "50% 51%"),
  threshold: shot("herringbone-floor-transition",
    "Flooring", "Doorway transition", "Continuous herringbone flooring through a doorway", "50% 54%"),
  sinkFaucet: shot("pull-down-faucet-black-sink",
    "Faucets", "Kitchen faucet", "Metal pull-down faucet above a black sink set into a wood countertop", "50% 27%"),
  crib: shot("compact-white-crib",
    "Nursery furniture", "Compact crib", "Small white slatted crib on casters beside a bed", "50% 60%"),
  stairwell: shot("forest-stairwell-accent-wall",
    "Interior finishes", "Stairwell accent wall", "Tall forest scene on a stairwell wall beside wooden treads and a handrail", "50% 49%"),
  pulls: shot("laundry-room-cabinet-pulls",
    "Cabinet hardware", "Cabinet pulls", "Brass-colored pulls on white cabinets above a laundry sink and appliances", "50% 28%"),
  porch: shot("04-porch-from-steps-tim-golden-hands-v2-768x576",
    "Holiday lights", "Porch lighting", "Warm white icicle lights along a covered porch"),
  bed: shot("bed-assembly-tim-golden-hands-watermark-768x576",
    "Bed frames", "Platform bed", "Assembled upholstered bed in its final position"),
  whiteTV: shot("tv-white-mantel-web-portfolio-v2-768x1024",
    "TV mounting", "TV above mantel", "Television mounted above a white mantel", "50% 35%"),
  blind: shot("IMG_6807-tim-golden-hands-v2-768x1024",
    "Blinds", "Fitted blind", "Gray pleated blind fitted inside a white window opening", "50% 8%"),
  floatShelves: shot("floating-shelves-laser-level",
    "Shelves", "Floating shelf alignment", "Two white floating shelves beside red laser level lines during installation", "50% 52%"),
  dresser: shot("wood-six-drawer-dresser",
    "Dressers", "Six-drawer dresser", "Wood dresser with two columns of three drawers below a wall-mounted screen", "50% 55%"),
  longRod: shot("curtain-rod-three-windows",
    "Curtain rods", "Wide curtain rod", "Long black curtain rod with a center support spanning three windows", "50% 27%"),
  dishwasher: shot("dishwasher-under-wood-counter",
    "Dishwashers", "Dishwasher fitting", "Dishwasher under a wood countertop to the right of a black sink during installation", "50% 62%"),
  hearth: shot("media-2700-portfolio-v2-768x1024",
    "Flooring", "Fireplace edge", "Plank floor cut to the shape of an angled hearth", "50% 40%"),
  curtains: shot("IMG_6811-tim-golden-hands-v2-768x1024",
    "Curtain rods", "Curtain rod", "Dark curtains on a wall-mounted rod above a window", "50% 17%"),
  tree: shot("01-lit-evergreen-tim-golden-hands-768x1024",
    "Holiday lights", "Evergreen lights", "Outdoor evergreen wrapped in warm white lights", "50% 51%"),
  floor: shot("media-2695-portfolio-v2-768x1024",
    "Flooring", "Light plank floor", "Light plank flooring continuing through a doorway", "50% 35%"),
  headboard: shot("IMG_6783-portfolio-v2-768x576",
    "Bed frames", "Headboard detail", "Upholstered button-tufted headboard with the frame assembled"),
  corner: shot("media-2697-portfolio-v2-768x1024",
    "Flooring", "Corner cuts", "Brown plank flooring fitted around an interior corner", "50% 46%"),
  fenceCorner: shot("white-fence-corner",
    "Fences", "Fence corner", "White fence sections meeting at a corner beside a house", "50% 65%"),
  greenArt: shot("framed-art-above-cubby-shelves",
    "Picture hanging", "Art above a shelving unit", "Wide green and blue artwork centered above black cubby shelves", "50% 44%"),
  vanity: shot("bathroom-vanity-in-progress",
    "Vanities", "Vanity work in progress", "Technician working inside a bathroom vanity below a dark-framed mirror", "50% 55%"),
  changingDresser: shot("white-dresser-with-changing-tray",
    "Dressers", "Nursery dresser", "White six-drawer dresser with recessed pulls and a raised changing tray", "50% 61%"),
  icicles: shot("02-icicle-lights-and-tree-tim-golden-hands-v2-768x576",
    "Holiday lights", "Icicle lights", "Lights along the porch and on a garden tree"),
  jamb: shot("media-2699-portfolio-v2-768x1024",
    "Flooring", "Door frame detail", "Close fit around the base of a door frame", "50% 53%"),
  rod: shot("IMG_6810-tim-golden-hands-v2-768x1024",
    "Curtain rods", "Window coverage", "Front view of the fitted rod and dark curtain panels", "50% 31%"),
  shade: shot("IMG_6804-tim-golden-hands-v2-768x1024",
    "Blinds", "Blind installation", "Side view of a mounted pleated blind", "50% 28%"),
  wreath: shot("05-wreath-closeup-tim-golden-hands-v2-768x576",
    "Holiday lights", "Lighted wreath", "Holiday wreath with lights on an exterior wall"),
  woodShelves: shot("wood-wall-shelving",
    "Shelves", "Wood shelving", "Three rows of natural wood shelves on vertical wall supports", "50% 43%"),
  bedMirror: shot("silver-frame-bedroom-mirror",
    "Mirrors", "Bedroom mirror", "Horizontal silver-framed mirror mounted over a bed between two lamps", "50% 48%"),
  ventCover: shot("ceiling-vent-cover",
    "Property maintenance", "Ceiling vent cover", "White rectangular vent cover flush against a textured ceiling", "50% 40%"),
  doubleRod: shot("curtain-rod-double-window",
    "Curtain rods", "Rod above a double window", "Slim dark curtain rod mounted above a pair of black-framed windows", "50% 18%"),
  bidet: shot("white-bidet-toilet-seat",
    "Bidet seats", "Bidet seat", "White bidet seat with a water line beside the toilet tank", "50% 42%"),
  portrait: shot("framed-portrait-dining-area",
    "Picture hanging", "Dining area artwork", "Framed black-and-white portrait hanging between two curtains above a dining chair", "50% 29%"),
  valve: shot("IMG_6844-768x1024",
    "Toilets", "New fill valve", "Toilet tank with the replacement fill valve in place", "50% 48%"),
  rackView: shot("garage-rack-ceiling-brackets",
    "Garage storage", "Ceiling supports", "View of the ceiling brackets and vertical supports of an overhead garage rack", "50% 57%"),
  wallToilet: shot("wall-hung-toilet-tile",
    "Toilets", "Wall-mounted fixture", "Wall-hung toilet with an exposed flush valve against white subway tile", "50% 65%"),
  oldValve: shot("IMG_6843-768x1024",
    "Toilets", "Before the repair", "Toilet tank before the fill valve was replaced", "50% 46%"),
  // First published in the 2024 gallery. Keep these at the end, including later WebP copies.
  outdoor: shot("gallery-4-web-portfolio-v2-768x576",
    "Furniture", "Patio furniture", "Assembled wicker chairs and tables on a terrace"),
  office: shot("desk-office-tim-golden-hands-v2-768x720",
    "Desks", "Office desks", "Assembled desks and chairs in a shared workspace", "50% 48%"),
  shelvesTV: shot("gallery-13-web",
    "TV mounting", "TV & cube shelves", "Mounted TV with gray and white cube shelves", "50% 32%"),
  decks: shot("gallery-2-web-portfolio-v2-768x1024",
    "Picture hanging", "Skateboard display", "Three skateboard decks mounted at staggered heights", "50% 31%"),
  microwave: shot("gallery-5-web-768x576",
    "Microwaves", "Microwave fitting", "Microwave fitted above a range", undefined, "gh-project-microwave"),
  rack: shot("gallery-8-tim-golden-hands-v2-768x1015",
    "Garage storage", "Overhead storage", "Storage rack suspended from a garage ceiling", "50% 49%"),
  gym: shot("gallery-7-web-portfolio-v2-768x1024",
    "Home gyms", "Home gym", "Assembled home strength training equipment", "50% 31%"),
  paint: shot("gallery-3-web-portfolio-v2-768x960",
    "Painting", "Room preparation", "Interior wall with trim masked before painting", "50% 57%"),
  sign: shot("gallery-11-tim-golden-hands-v2-768x1024",
    "Office signs & boards", "Office lettering", "Individual black letters installed on an office wall", "50% 39%"),
  mailbox: shot("gallery-6-web-portfolio-v2-768x1024",
    "Mailboxes", "Post-mounted box", "Black mailbox mounted on a curbside post", "50% 40%"),
  board: shot("gallery-10-web-portfolio-v2-768x1024",
    "Office signs & boards", "Whiteboard", "Whiteboard mounted in an office hallway", "50% 64%"),
};

// Extra detail views belong with their individual services.
const serviceOnly = new Set([work.oldValve, work.rackView, work.wallToilet]);

// Only these reviewed public files are eligible for static grid thumbnails.
// Owner and CRM additions always go through the access-checked photo endpoint.
export const projectOriginals = Object.values(work);

// Explicit matches prevent a generic project from becoming a brand endorsement
// or an unverified city example. Add later projects at the owner desk.
const examples: Record<string, ProjectPhoto[]> = {
  "assembly-home-safety": [work.pergola, work.cornerDesk, work.playset, work.bed, work.gym, work.gazebo],
  "furniture-assembly": [work.cornerDesk, work.bed, work.outdoor, work.office, work.headboard, work.dresser],
  "baby-furniture-assembly": [work.crib, work.changingDresser],
  "closet-installation": [work.closet],
  "dresser-assembly": [work.dresser, work.changingDresser],
  "bed-frame-assembly": [work.bed, work.headboard],
  "desk-assembly": [work.cornerDesk, work.office],
  "gazebo-pergola-assembly": [work.pergola, work.gazebo],
  "playset-assembly": [work.playset, work.climber],
  "overhead-garage-storage-rack-installation": [work.rack, work.rackView],
  "gym-equipment-assembly": [work.gym],
  "sofa-assembly": [work.outdoor],
  "handyman-repairs": [work.hall, work.posters, work.curtains, work.paint, work.blind, work.decks],
  "blind-installation": [work.blind, work.shade],
  "curtain-rod-installation": [work.curtains, work.longRod, work.doubleRod, work.rod],
  "interior-painting": [work.paint],
  "laminate-lvp-installation": [work.hall, work.threshold, work.hearth, work.floor, work.jamb, work.corner],
  "mailbox-installation": [work.mailbox],
  "mirror-mounting": [work.sofaMirror, work.bedMirror],
  "picture-hanging": [work.posters, work.sofaArt, work.greenArt, work.decks, work.portrait],
  "shelf-installation": [work.floatShelves, work.woodShelves, work.mantelTV, work.shelvesTV],
  "kitchen-bathroom-fittings": [work.microwave, work.dishwasher, work.pulls],
  "cabinet-handle-replacement": [work.pulls, work.dishwasher],
  "dishwasher-installation": [work.dishwasher],
  "over-the-range-microwave-installation": [work.microwave],
  "outdoor-repairs-installations": [work.fenceRun, work.mailbox, work.porch, work.tree],
  "fence-repair": [work.fenceRun, work.fenceCorner],
  "christmas-light-installation": [work.porch, work.tree, work.icicles, work.wreath],
  "plumbing-fixtures": [work.sinkFaucet, work.vanity, work.bidet, work.oldValve, work.valve],
  "bidet-attachment-installation": [work.bidet],
  "faucet-replacement": [work.sinkFaucet, work.pulls],
  "vanity-installation": [work.vanity],
  "toilet-repair-replacement": [work.oldValve, work.valve, work.wallToilet],
  "property-maintenance": [work.sign, work.board, work.ventCover],
  "recurring-property-maintenance": [work.ventCover],
  "office-shop-repairs": [work.board, work.sign],
  "office-shelving-signs-boards": [work.sign, work.board],
  "renovation-property-improvements": [work.hall, work.stairwell, work.threshold, work.paint, work.floor],
  "tv-entertainment-setup": [work.mantelTV, work.projector, work.darkTV, work.shelvesTV, work.whiteTV],
  "cable-concealment-soundbar-installation": [work.mantelTV, work.darkTV],
  "mantel-floating-shelf-installation": [work.mantelTV, work.floatShelves],
  // The screen in this photo names Samsung. The other brand pages have no photo of their own yet.
  "samsung-tv-mounting": [work.darkTV],
  "tv-mounting-in-the-denver-area": [work.mantelTV, work.darkTV, work.whiteTV, work.shelvesTV],
};

export const team = shot("tim-golden-hands-hero-1672-1024x576", "Team", "Tim Golden Hands team, Denver",
  "Three members of the Tim Golden Hands team beside the work van", "39% 50%");

// Give later uploads the same filter as the matching curated examples.
// Keep the exact public service label when the portfolio has no match yet.
export function projectCategory(service: string, label: string) {
  const photos = examples[service.split("/").at(-2)!];
  const first = photos?.[0];
  return first && photos.every(p => p.category === first.category) ? first.category : label;
}

/** The owner's own photo in place of one on this page. */
export function editedPhoto(photo: ProjectPhoto, edits?: PageEdits): ProjectPhoto {
  const change = edits?.photos.find(({ was }) => was === photo.src);
  if (!change) return photo;
  const { id, category } = photo;
  return { id, category, src: photoAddress(change.id), alt: change.alt, caption: change.alt, source: "edit" };
}

export function portfolio(page: Pick<SitePage, "path" | "kind" | "edits">, approved: VisiblePicture[] = []): ProjectPhoto[] {
  const gallery = page.kind === "gallery";
  const slug = page.path.split("/").at(-2)!;
  const originals = gallery ? projectOriginals.filter(item => !serviceOnly.has(item)) :
    page.kind === "city-service" ? [] : examples[slug] ?? [];
  const fresh = approved.map(item => ({ ...item, category: item.category ?? "Recent work" }));
  const photos = [...fresh, ...originals].map(photo => editedPhoto(photo, page.edits));
  return gallery ? photos : photos.slice(0, 6);
}
