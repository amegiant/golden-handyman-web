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
          <div>{categories.slice(5).map(chip)}</div>
        </details>
      )}
      <span role="status" className="screen-reader-text" />
    </div>
  );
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
            <figcaption>{caption}</figcaption>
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
          <p>Explore our portfolio of completed projects around Denver. Choose a service or select a photo for a closer look.</p>
        </div>
      </section>
      <div className="shell portfolio">
        <WorkGallery photos={portfolio(page, pictures)} filters />
        <Link className="button" href="/contact/#gh-request-section" prefetch={false}>Want this done? Request an estimate</Link>
      </div>
    </>
  );
}
