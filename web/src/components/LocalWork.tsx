import type { SitePage, PageLink } from "@/content/types";
import { isCity, nearby, regionOf, type Region } from "@/content/service-areas";
import type { LocalWork } from "@/server/local-work";

const areas: { name: Region; d: string; x: number; y: number }[] = [
  { name: "Boulder area", d: "M7 13H106L131 47L105 75H7Z", x: 62, y: 49 },
  { name: "North metro", d: "M111 13H303V75H169L136 47Z", x: 215, y: 49 },
  { name: "West metro", d: "M7 80H106L117 120L88 176H7Z", x: 59, y: 128 },
  { name: "Denver", d: "M111 77L134 52L168 81H201V139H126Z", x: 156, y: 103 },
  { name: "South metro", d: "M124 144H201L210 206H88Z", x: 154, y: 185 },
  { name: "East & southeast", d: "M206 80H303V206H215L206 140Z", x: 255, y: 135 },
];

function AreaDiagram({ active }: { active?: Region }) {
  return (
    <svg className="coverage-map" viewBox="0 0 310 217" role="img"
      aria-label={active ? active + " in the Denver service area. Schematic map." : "Denver service areas. Schematic map."}>
      {areas.map(({ name, d, x, y }) => (
        <g key={name}>
          <path d={d} fill={name === active || (!active && name === "Denver") ? "var(--gold)" : "#e7ebe2"} />
          <text x={x} y={y} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--ink)">
            {name === "East & southeast" ? <>East &amp;<tspan x={x} dy={15}>southeast</tspan></> : name}
          </text>
        </g>
      ))}
    </svg>
  );
}

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function Service({ link }: { link: PageLink }) {
  return <a href={link.href}>{link.label}</a>;
}

export function LocalProjects({ page, work }: { page: SitePage; work?: LocalWork }) {
  if (!work || (!work.jobs.length && !work.popular.length && !work.zips.length)) return null;
  const city = isCity(page.city) ? page.city : undefined;
  const area = city ?? "the Denver area";
  return (
    <div className="local-projects">
      {(work.jobs.length > 0 || work.popular.length > 0) && (
        <div className="local-lists">
          {work.jobs.length > 0 && <section data-crm="jobs">
            <h2>Recent jobs in {area}</h2>
            <ul className="recent-list">
              {work.jobs.map((job, i) => <li key={i}>
                <Service link={job} />
                <time dateTime={job.month}>{monthName.format(new Date(job.month + "-01T00:00:00Z"))}</time>
              </li>)}
            </ul>
          </section>}
          {work.popular.length > 0 && <section data-crm="popular">
            <h2>Popular in {area}</h2>
            <ul className="popular-list">
              {work.popular.map(service => <li key={service.href}><Service link={service} /></li>)}
            </ul>
          </section>}
        </div>
      )}
      {work.zips.length > 0 && <section className="area-diagram" data-crm="coverage">
        <h2>{city ?? "Denver"} service area</h2>
        <figure>
          <AreaDiagram active={city ? regionOf(city) : undefined} />
          <figcaption>{city && regionOf(city) + " · "}Service areas, not to scale</figcaption>
        </figure>
        <h3>ZIP codes with completed jobs</h3>
        <ul className="area-zips">{work.zips.map(zip => <li key={zip}>{zip}</li>)}</ul>
        {city && <p><strong>Nearby</strong> {nearby[city].join(" · ")}</p>}
      </section>}
    </div>
  );
}
