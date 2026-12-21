import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { paths } from "@/content/pages";
import { reshootList } from "@/server/photos/reshoots";
import { cities } from "@/content/service-areas";
import { editingAvailable } from "@/server/admin/editor";
import { owner } from "@/server/admin/access";
import { deliveryOverview, privateDirectory } from "@/server/admin/storage";
import { photoChecklist } from "@/server/photos/catalog";
import { photosEnabled } from "@/server/photos/feed";
import { activeSlots, photoSlots } from "@/server/photos/slots";
import { portfolio } from "@/content/portfolio";
import "./admin.css";

export const metadata = { title: "Site desk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!owner(await headers())) notFound();
  const { services, reshoots } = photoChecklist();
  const status = deliveryOverview();
  let available = !!privateDirectory(process.env.SITE_DATA_DIR);
  let flagged: ReturnType<typeof reshootList> = [];
  let reviewed: ReturnType<typeof activeSlots> = [];
  try {
    if (available) {
      reviewed = activeSlots();
      flagged = reshootList();
    }
  } catch {
    available = false;
  }
  const missing = services.flatMap(row => {
    const saved = reviewed.filter(p => p.service === row.path && p.kind === "project").length;
    const count = saved + portfolio({ path: row.path, kind: "service" }).length;
    return count >= 3 ? [] : [{ ...row, status: count ? count + " of 3 examples" : "Project photo needed" }];
  });
  return (
    <div className="shell owner" lang="en">
      <p className="eyebrow">Private · Tim Golden Hands</p>
      <h1>Website desk</h1>
      {editingAvailable() && <Link href="/admin/editor/" prefetch={false}>Page drafts</Link>}
      <section>
        <h2>Lead delivery</h2>
        {status ? <>
          <p>{status.sent} delivered · {status.pending} pending · Oldest waiting {status.minutes} min</p>
          {status.latest && <p>Last delivery <time dateTime={status.latest}>{status.latest}</time></p>}
          {status.minutes >= 15 && <strong>Check the delivery queue.</strong>}
        </> : <p>Delivery totals unavailable. Check the queue configuration.</p>}
      </section>
      <div className="desk-columns">
        <section>
          <h2>Project photo</h2>
          <p>{photosEnabled() ? "Approved photos can appear on the website." : "Photo display is off. Original pages stay in place."}</p>
          {!available && <strong>Private storage unavailable. Uploads disabled.</strong>}
          <form action="/api/admin/photos" method="post" encType="multipart/form-data">
            <fieldset disabled={!available}>
              <input type="hidden" name="action" value="add" />
              <label>Service
                <select name="service" required defaultValue="">
                  <option value="" disabled>Choose the exact service</option>
                  {services.map(row => <option key={row.path} value={row.path}>{row.heading}</option>)}
                </select>
              </label>
              <label>City
                <select name="city" required defaultValue="">
                  <option value="" disabled>Choose the job city</option>
                  {[...cities].sort().map(city => <option key={city}>{city}</option>)}
                </select>
              </label>
              <label>Photo number for this service and city
                <select name="slot" required defaultValue="">
                  <option value="" disabled>Choose a number from 1 to 6</option>
                  {photoSlots.map(slot => <option key={slot}>{slot}</option>)}
                </select>
              </label>
              <p>Use a different number for each photo. Reusing a number replaces that photo.
                <a href="#reviewed"> Check the current numbers</a> before saving.</p>
              <label>Photo type
                <select name="kind" required defaultValue="">
                  <option value="" disabled>Choose a type</option>
                  <option value="project">Our work</option>
                  <option value="before">Customer photo · Before</option>
                </select>
              </label>
              <label>JPEG, PNG or WebP · 12 MiB max · 360 px minimum per side
                <input type="file" accept="image/jpeg,image/png,image/webp" name="photo" required />
              </label>
              <p>Use completed furniture assembly only for furniture brands, including Lowe’s, Sam’s Club and ClosetMaid. Only crop, straighten and correct light or white balance. Keep the work as it is. Retake unclear photos.</p>
              <label><input type="checkbox" name="verified" value="yes" required /> I verified the project, usage rights, service and city. No stock images.</label>
              <label><input type="checkbox" name="privacyReviewed" value="yes" required /> Checked for faces, reflections, plates, names, house numbers and addresses. None visible.</label>
              <label><input type="checkbox" name="consent" value="yes" /> For Before, I have permission to publish this customer photo.</label>
              <label><input type="checkbox" name="approved" value="yes" required /> Approved for the website and gallery</label>
              <button className="button" type="submit">Save approved photo</button>
            </fieldset>
          </form>
        </section>
        <section id="reshoots">
          <h2>Reshoot list</h2>
          <details open={flagged.length > 0}>
            <summary>Flag a page for a better photo · {flagged.length} open</summary>
            <form action="/api/admin/reshoots" method="post">
              <input type="hidden" name="action" value="flag" />
              <label>Page with a weak photo
                <select name="path" required defaultValue="">
                  <option value="" disabled>Choose a page</option>
                  {paths.filter(path => !flagged.some(row => row.path === path)).map(path => <option key={path}>{path}</option>)}
                </select>
              </label>
              <button disabled={!available} type="submit">Add to reshoot list</button>
            </form>
            {flagged.map(({ path, version }) => (
              <form action="/api/admin/reshoots" method="post" key={version}>
                <input type="hidden" name="action" value="resolve" />
                <input type="hidden" name="path" value={path} />
                <input type="hidden" name="version" value={version} />
                <a href={path}>{path}</a>{" "}<button type="submit">Mark done</button>
              </form>
            ))}
          </details>
          <p>Start here. Each service needs at least three examples. For toilet repair, capture a leak repair.</p>
          <ol>{missing.filter(row => row.rank < 100).map(row => <li key={row.path}>
            <a href={row.path}>{row.heading}</a><small>{row.status}</small>
          </li>)}</ol>
          <details>
            <summary>More services with fewer than three examples</summary>
            <ul>{missing.filter(row => row.rank === 100).map(row => (
              <li key={row.path}><a href={row.path}>{row.heading}</a><small>{row.status}</small></li>
            ))}</ul>
          </details>
          <details>
            <summary>Withheld images and city pages</summary>
            <ul>{reshoots.map(row => <li key={row.path}><a href={row.path}>{row.path}</a> {row.issue}</li>)}</ul>
          </details>
          <p>Check the current page for newly approved CRM photos before arranging a shoot.</p>
        </section>
      </div>
      <section id="reviewed">
        <h2>Approved here</h2>
        <p>The six newest photos appear on a service page. Withdraw a photo to hide it. Manage CRM approvals in the CRM.</p>
        {!reviewed.length && <p>No active website slots.</p>}
        {reviewed.map(({ service, city, kind, version, slot }) => (
          <form key={version} action="/api/admin/photos" method="post" encType="multipart/form-data">
            <input type="hidden" name="action" value="withdraw" />
            <input type="hidden" name="service" value={service} />
            <input type="hidden" name="city" value={city} />
            <input type="hidden" name="slot" value={slot} />
            <input type="hidden" name="version" value={version} />
            <a href={service}>{services.find(row => row.path === service)?.heading}</a> · {city} · #{slot} · {kind}{" "}
            <button type="submit">Withdraw</button>
          </form>
        ))}
      </section>
    </div>
  );
}
