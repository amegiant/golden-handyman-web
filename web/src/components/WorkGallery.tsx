import type { CheerioAPI } from "cheerio";
import Link from "next/link";
import { portfolio, type ProjectPhoto } from "@/content/portfolio";
import type { SitePage } from "@/content/types";
import type { VisiblePicture } from "@/server/photos/image";

function Filters({ photos }: { photos: ProjectPhoto[] }) {
  const categories = [...new Set(photos.map(photo => photo.category))];
  const chip = (category: string) => (
    <button type="button" key={category} data-category={category} aria-pressed={!category}>
      {category || "All"}
    </button>
  );
  return (
    <div className="work-filters" role="group" aria-label="Filter by service">
      {chip("")}
      {categories.slice(0, 5).map(chip)}
      {categories.length > 5 && (
        <details>
          <summary>More services</summary>
          <div>{categories.slice(5).sort((a, b) => a.localeCompare(b, "en")).map(chip)}</div>
        </details>
      )}
      <span role="status" className="screen-reader-text" />
    </div>
  );
}

const serviceByCategory = new Map([
  ["Gazebos & pergolas", "/services/assembly-home-safety/gazebo-pergola-assembly/"],
  ["Playsets", "/services/assembly-home-safety/playset-assembly/"],
  ["Projector screens", "/services/tv-entertainment-setup/"],
  ["TV mounting", "/tv-mounting-in-the-denver-area/"],
  ["Flooring", "/services/handyman-repairs/laminate-lvp-installation/"],
  ["Desks", "/services/assembly-home-safety/desk-assembly/"],
  ["Picture hanging", "/services/handyman-repairs/picture-hanging/"],
  ["Holiday lights", "/services/outdoor-repairs-installations/christmas-light-installation/"],
  ["Bed frames", "/services/assembly-home-safety/bed-frame-assembly/"],
  ["Blinds", "/services/handyman-repairs/blind-installation/"],
  ["Curtain rods", "/services/handyman-repairs/curtain-rod-installation/"],
  ["Toilets", "/services/plumbing-fixtures/toilet-repair-replacement/"],
  ["Furniture", "/services/assembly-home-safety/furniture-assembly/"],
  ["Microwaves", "/services/kitchen-bathroom-fittings/over-the-range-microwave-installation/"],
  ["Garage storage", "/services/assembly-home-safety/overhead-garage-storage-rack-installation/"],
  ["Home gyms", "/services/assembly-home-safety/gym-equipment-assembly/"],
  ["Painting", "/services/handyman-repairs/interior-painting/"],
  ["Office signs & boards", "/services/property-maintenance/office-shelving-signs-boards/"],
  ["Mailboxes", "/services/handyman-repairs/mailbox-installation/"],
  ["Bidet seats", "/services/plumbing-fixtures/bidet-attachment-installation/"],
  ["Cabinet hardware", "/services/kitchen-bathroom-fittings/cabinet-handle-replacement/"],
  ["Closets", "/services/assembly-home-safety/closet-installation/"],
  ["Dishwashers", "/services/kitchen-bathroom-fittings/dishwasher-installation/"],
  ["Dressers", "/services/assembly-home-safety/dresser-assembly/"],
  ["Faucets", "/services/plumbing-fixtures/faucet-replacement/"],
  ["Fences", "/services/outdoor-repairs-installations/fence-repair/"],
  ["Interior finishes", "/services/renovation-property-improvements/"],
  ["Mirrors", "/services/handyman-repairs/mirror-mounting/"],
  ["Nursery furniture", "/services/assembly-home-safety/baby-furniture-assembly/"],
  ["Property maintenance", "/services/property-maintenance/recurring-property-maintenance/"],
  ["Shelves", "/services/handyman-repairs/shelf-installation/"],
  ["Vanities", "/services/plumbing-fixtures/vanity-installation/"],
]);

function ProjectCaption({ category, caption }: Pick<ProjectPhoto, "category" | "caption">) {
  const href = serviceByCategory.get(category);
  if (!href) return caption;
  return <a href={href} aria-label={caption + " — " + category + " service"}>{caption}</a>;
}

export function WorkGallery({ photos, filters = false }: { photos: ProjectPhoto[]; filters?: boolean }) {
  if (!photos.length) return null;
  return (
    <div className="work-gallery" data-project-gallery="" role="region" aria-label="Project photos">
      {filters && <Filters photos={photos} />}
      <div className="work-grid" data-count={photos.length}>
        {photos.map(({ src, caption, id, alt, position, category, source }, i) => (
          <figure key={src} id={id} data-service={category}
            data-crm={source === "crm" ? "photo" : undefined} data-slot={source === "slot" ? "photo" : undefined}>
            <div className="work-frame" data-full={src}>
              <picture>
                {!source && <source type="image/webp" srcSet={src} />}
                {/* The server already publishes WebP variants and verifies private photo approval on read. */}
                <img alt={alt} width="640" height="480" loading={i < 2 ? "eager" : "lazy"} decoding="async"
                  style={position ? { objectPosition: position } : undefined} src={src} />
              </picture>
            </div>
            <figcaption>
              {filters ? <ProjectCaption caption={caption} category={category} /> : caption}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function GalleryPage({ page, pictures, $ }: { page: SitePage; pictures: VisiblePicture[]; $: CheerioAPI }) {
  const background = $(".gh-gallery-intro > picture").first();
  return (
    <>
      <section className="gh-gallery-intro">
        {/* Keep the original WordPress background and the short introduction. */}
        <picture dangerouslySetInnerHTML={{ __html: background.html() ?? "" }} />
        <div>
          <h1>{page.heading}</h1>
          <p>Browse our work by service. Select a photo for a closer look or follow the caption to see what’s included.</p>
        </div>
      </section>
      <div className="shell portfolio">
        <WorkGallery photos={portfolio(page, pictures)} filters />
        <Link className="button" href="/contact/#gh-request-section" prefetch={false}>Want this done? Request an estimate</Link>
      </div>
    </>
  );
}
