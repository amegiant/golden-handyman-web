import { isCity } from "@/content/service-areas";
import { withStore } from "../admin/storage";
import { cleanImage, project, uploadLimit, type Picture } from "./image";
import { destinations, furnitureBrand, type Scope } from "./catalog";
import type { DatabaseSync } from "node:sqlite";

export const photoSlots = [1, 2, 3, 4, 5, 6];

function hasSlots(db: DatabaseSync) {
  return db.prepare("PRAGMA table_info(project_photos)").all().some(row => row.name === "slot");
}

// Select latest revisions before testing visibility. Withdrawing a replacement
// must never make an older image public again.
function published(slots: boolean) {
  return `FROM project_photos
    WHERE id IN (SELECT MAX(id) FROM project_photos GROUP BY service,city${slots ? ",slot" : ""})
    AND enabled = 1`;
}

function active(scope: Scope, images: boolean) {
  return withStore(false, db => {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_photos'").get()) return [];
    const slots = hasSlots(db);
    const fields = `service,city,kind,id,${slots ? "slot" : "1 AS slot"}${images ? ",photo" : ""}`;
    const limit = scope.gallery ? 18 : scope.service || scope.section ? photoSlots.length : 1;
    return db.prepare(`SELECT ${fields} ${published(slots)}
      AND (? IS NULL OR service = ?) AND (? IS NULL OR city = ?)
      AND (? IS NULL OR service LIKE ?)
      ORDER BY id DESC LIMIT ?`).all(scope.service ?? null, scope.service ?? null, scope.city ?? null,
        scope.city ?? null, scope.section ?? null, scope.section ? scope.section + "%" : null, images ? limit : 5000);
  }) ?? [];
}

export function activeSlots() {
  return active({ gallery: true }, false).map(row => ({
    service: String(row.service), city: String(row.city), kind: String(row.kind), version: Number(row.id),
    slot: Number(row.slot),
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
  // Old forms wrote one slot per service/city. Retain that exact behavior.
  const slot = form.get("slot") ?? "1";
  if (typeof slot !== "string" || !photoSlots.some(n => String(n) === slot)) return;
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
    db.exec(`BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS project_photos (
      id INTEGER PRIMARY KEY, service TEXT NOT NULL, city TEXT NOT NULL,
      kind TEXT, enabled INTEGER NOT NULL, photo BLOB, reviewed_at INTEGER NOT NULL,
      slot INTEGER NOT NULL DEFAULT 1 CHECK(slot BETWEEN 1 AND 6),
      CHECK((enabled=1 AND kind IN ('project','before') AND photo IS NOT NULL)
        OR (enabled=0 AND kind IS NULL AND photo IS NULL))
    )`);
    if (!hasSlots(db)) db.exec("ALTER TABLE project_photos ADD COLUMN slot INTEGER NOT NULL DEFAULT 1 CHECK(slot BETWEEN 1 AND 6)");
    db.exec("CREATE INDEX IF NOT EXISTS project_slots ON project_photos(service,city,slot,id)");
    // A stale form must never withdraw a newer replacement or another slot.
    const result = bytes
      ? db.prepare(`INSERT INTO project_photos(service,city,slot,kind,enabled,photo,reviewed_at)
          VALUES(?,?,?,?,1,?,?)`).run(service, city, slot, String(kind), bytes, Date.now())
      : db.prepare(`INSERT INTO project_photos(service,city,slot,enabled,reviewed_at)
          SELECT service,city,slot,0,? ${published(true)} AND service=? AND city=? AND slot=? AND id=?`)
        .run(Date.now(), service, city, slot, version);
    db.exec("COMMIT");
    return result.changes;
  });
  if (changed) return destinations(service, city);
}
