import { isCity } from "@/content/service-areas";
import { withStore } from "../admin/storage";
import { cleanImage, project, uploadLimit, type Picture } from "./image";
import { destinations, furnitureBrand, type Scope } from "./catalog";

const published = `FROM project_photos
  WHERE id IN (SELECT MAX(id) FROM project_photos GROUP BY service,city)
  AND enabled = 1`;

function active(scope: Scope, images: boolean) {
  return withStore(false, db => {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_photos'").get()) return [];
    const fields = images ? "service,city,kind,id,photo" : "service,city,kind,id";
    return db.prepare(`SELECT ${fields} ${published}
      AND (? IS NULL OR service = ?) AND (? IS NULL OR city = ?)
      ORDER BY id DESC LIMIT ?`).all(scope.service ?? null, scope.service ?? null, scope.city ?? null,
        scope.city ?? null, images ? (scope.gallery ? 4 : 1) : 5000);
  }) ?? [];
}

export function activeSlots() {
  return active({ gallery: true }, false).map(row => ({
    service: String(row.service), city: String(row.city), kind: String(row.kind), version: Number(row.id),
  }));
}

export function slotPictures(scope: Scope): Picture[] {
  if (!process.env.SITE_DATA_DIR) return [];
  return active(scope, true).flatMap(row => {
    const { city, kind, photo, service } = row;
    if (!isCity(city) || typeof service !== "string" || !project(service, city) ||
        !(photo instanceof Uint8Array) || (kind !== "before" && kind !== "project")) return [];
    return [{ service, city, kind, bytes: Buffer.from(photo) }];
  });
}

export async function saveSlot(form: FormData) {
  const service = form.get("service");
  const city = form.get("city");
  const action = form.get("action");
  if (!isCity(city) || typeof service !== "string" || !project(service, city) ||
      !Array.from(form.keys()).every(key => form.getAll(key).length === 1)) return;
  const kind = form.get("kind");
  const version = Number(form.get("version"));
  let bytes: Buffer | undefined;
  if (action === "add") {
    const input = form.get("photo");
    if (!(input instanceof File) || input.size > uploadLimit || !input.type ||
        form.get("approved") !== "yes" || form.get("privacyReviewed") !== "yes" ||
        form.get("verified") !== "yes" || (kind !== "before" && kind !== "project") ||
        (kind === "before" && (form.get("consent") !== "yes" || furnitureBrand(service)))) return;
    bytes = await cleanImage(Buffer.from(await input.arrayBuffer()), input.type);
    if (!bytes) return;
  } else if (action !== "withdraw" || !Number.isSafeInteger(version) || version <= 0) return;

  const changed = withStore(true, db => {
    db.exec(`CREATE TABLE IF NOT EXISTS project_photos (
      id INTEGER PRIMARY KEY, service TEXT NOT NULL, city TEXT NOT NULL,
      kind TEXT, enabled INTEGER NOT NULL, photo BLOB, reviewed_at INTEGER NOT NULL,
      CHECK((enabled=1 AND kind IN ('project','before') AND photo IS NOT NULL)
        OR (enabled=0 AND kind IS NULL AND photo IS NULL))
    );
    CREATE INDEX IF NOT EXISTS project_lookup ON project_photos(service,city,id)`);
    if (bytes) return db.prepare(`INSERT INTO project_photos(service,city,kind,enabled,photo,reviewed_at)
      VALUES(?,?,?,1,?,?)`).run(service, city, String(kind), bytes, Date.now()).changes;
    // A stale form must never withdraw a newer replacement.
    return db.prepare(`INSERT INTO project_photos(service,city,enabled,reviewed_at)
      SELECT service,city,0,? ${published} AND service=? AND city=? AND id=?`)
      .run(Date.now(), service, city, version).changes;
  });
  if (changed) return destinations(service, city);
}
