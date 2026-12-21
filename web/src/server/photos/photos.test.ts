import { mkdtempSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { getPage, paths } from "@/content/pages";
import { isService } from "@/content/types";
import { placePictures } from "@/content/project-pictures";
import { prepareDocument } from "@/content/document";
import { portfolio } from "@/content/portfolio";
import { deliveryOverview, privateDirectory, withStore } from "../admin/storage";
import { adminForm, owner } from "../admin/access";
import { reshootList, updateReshoot } from "./reshoots";
import { activeSlots, saveSlot, slotPictures } from "./slots";
import { destinations, furnitureBrand, photoAudit, photoChecklist, photoScope } from "./catalog";
import { approvedPicture, cleanImage, present, project, publicLimit } from "./image";
import { photosEnabled, projectPictures, readPicture } from "./feed";

const service = "/services/drywall-repair/";
const other = "/services/plumbing-fixtures/faucet-replacement/";
const brand = "/services/assembly-home-safety/ikea-furniture-assembly/";
const city = "Centennial";
const local = "http://127.0.0.1:8091";
const page = getPage(service)!;
const sample = { service, city, approved: true, privacyReviewed: true, kind: "project" };
const create = { width: 640, height: 480, channels: 3, background: "#ffc600" } as const;
const fixture = sharp({ create }).withExif({ IFD0: { ImageDescription: "test only" } }).webp().toBuffer();

function temp() {
  return mkdtempSync(join(tmpdir(), "project-fixture-"));
}

function setup() {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_ENV", "staging");
  vi.stubEnv("SITE_ADMIN_MODE", "fixture");
  vi.stubEnv("SITE_ADMIN_GATE", "");
  vi.stubEnv("SITE_ADMIN_ORIGIN", local);
  vi.stubEnv("SITE_PHOTOS", "fixture");
  vi.stubEnv("SITE_DATA_DIR", temp());
  vi.stubEnv("CRM_SITE_TOKEN", "");
  vi.stubEnv("CRM_PUBLIC_READS", "fixture");
  vi.stubEnv("CRM_BASE_URL", "http://127.0.0.1:8092");
}

afterEach(() => vi.unstubAllEnvs());

it("maps all service, city, gallery and local-service URLs to matching projects", () => {
  const pages = paths.map(path => getPage(path)!);
  for (const row of pages) {
    const scope = photoScope(row);
    expect(!!scope, row.path).toBe(isService(row.kind) || ["gallery", "city", "section"].includes(row.kind));
    if (isService(row.kind)) expect(project(scope?.service, row.city ?? city)).toBe(true);
    if (row.city) expect(destinations(scope?.service ?? service, row.city), row.path).toContain(row.path);
  }
  const catalog = readFileSync("docs/a17/photos.csv", "utf8").trim().split("\n").slice(1);
  expect(catalog.length).toBe(150);
  for (const line of catalog) {
    const [kind, path, service, city, poster] = line.split(",");
    const data = getPage(path!)!;
    const scope = photoScope(data)!;
    expect([kind, service, city, poster], path).toEqual([
      data.kind, scope.service ?? "", scope.city ?? "", photoAudit(data).poster ? "yes" : "no",
    ]);
    if (data.heading.includes("Furniture &") && data.kind === "service") expect(furnitureBrand(data.path)).toBe(true);
  }
  const primary = pages.filter(row => row.kind === "service");
  expect(primary).toHaveLength(98);
  expect(primary.filter(p => photoAudit(p).image)).toHaveLength(15);
  expect(primary.filter(p => photoAudit(p).illustration)).toHaveLength(6);
  expect(primary.filter(p => !photoAudit(p).image && !photoAudit(p).illustration)).toHaveLength(78);
  const { services, reshoots } = photoChecklist();
  expect(services).toHaveLength(104);
  expect(services.filter(p => p.rank < 100)).toHaveLength(20);
  expect(services[0]?.path).toMatch(/garbage-disposal/);
  const pending = reshoots.map(row => row.path);
  expect(pending).toEqual(expect.arrayContaining(["/gallery/", "/handyman-highlands-ranch/"]));
  for (const path of ["/handyman-englewood/", "/handyman-castle-rock/", "/handyman-cherry-hills-village/", "/tv-mounting-in-the-denver-area/"]) {
    expect(pending).not.toContain(path);
  }
}, 15_000);

it("requires same origin, an explicit mode and an isolated development listener", async () => {
  setup();
  const headers = new Headers({ host: new URL(local).host, origin: local, "sec-fetch-site": "same-origin" });
  expect(owner(headers, true)).toBe(true);
  const payload = new URLSearchParams({ action: "demo" });
  const request = () => new Request(local + "/api/admin/photos", { method: "POST", headers, body: payload });
  expect(await adminForm(request(), 4)).toBeUndefined();
  expect((await adminForm(request(), 40))?.get("action")).toBe("demo");
  expect(await adminForm(request(), 40, true)).toBeUndefined();
  headers.set("sec-fetch-site", "cross-site");
  expect(owner(headers, true)).toBe(false);
  headers.set("sec-fetch-site", "same-origin");
  headers.set("origin", "https://example.invalid");
  expect(owner(headers, true)).toBe(false);
  headers.set("host", "example.invalid");
  expect(owner(headers)).toBe(false);
  headers.set("host", new URL(local).host);
  vi.stubEnv("NODE_ENV", "production");
  expect(owner(headers)).toBe(false);
  expect(photosEnabled()).toBe(false);
  vi.stubEnv("SITE_ADMIN_MODE", "enabled");
  vi.stubEnv("SITE_ENV", "production");
  headers.set("host", "golden-handyman.com");
  expect(owner(headers)).toBe(false);
});

it("rejects unsafe storage and counts only actual deliveries and outstanding leads", () => {
  const directory = temp();
  expect(privateDirectory(process.cwd())).toBeUndefined();
  expect(privateDirectory(".")).toBeUndefined();
  const alias = join(temp(), "alias");
  symlinkSync(directory, alias);
  expect(privateDirectory(alias)).toBeUndefined();
  vi.stubEnv("LEAD_MODE", "enabled");
  vi.stubEnv("LEAD_DATA_DIR", directory);
  const db = new DatabaseSync(join(directory, "leads.sqlite"));
  db.exec("CREATE TABLE leads (ref TEXT,created INTEGER,delivered INTEGER); CREATE TABLE booking_conflicts(ref TEXT)");
  db.exec("INSERT INTO leads VALUES ('one',1,2),('two',1,NULL),('conflict',1,NULL); INSERT INTO booking_conflicts VALUES ('conflict')");
  db.close();
  expect(deliveryOverview()).toMatchObject({ sent: 1, pending: 1, latest: new Date(2).toISOString() });
  vi.stubEnv("SITE_DATA_DIR", directory);
  expect(() => withStore(true, () => 0)).toThrow();
});

it("ignores missing consent, stock images, private fields and inaccurate project labels", async () => {
  const entry = { ...sample, webp: (await fixture).toString("base64") };
  for (const patch of [{ approved: false }, { approved: undefined }, { privacyReviewed: false }, { kind: "stock" },
    { name: "fixture" }, { address: "fixture" }, { webp: "not-an-image" }, { service: other }, { city: "Denver" },
    { city: "Unknown" }, { service: "/services/" }, { kind: "before" }]) {
    expect(await approvedPicture({ ...entry, ...patch }, { service, city })).toBeUndefined();
  }
  expect(await approvedPicture({ ...entry, kind: "before", consent: true, service: brand }, { gallery: true })).toBeUndefined();
  const before = await approvedPicture({ ...entry, kind: "before", consent: true }, { service });
  expect(present(before!, service, "crm").caption).toBe("Before");
  expect(await approvedPicture(entry, {})).toBeUndefined();
  const furniture = await approvedPicture({ ...entry, service: brand }, { city });
  expect(present(furniture!, brand, "crm").caption).toBe("Furniture assembly · our project");
});

it("strips metadata, applies orientation and refuses disguised, tiny or malformed files", async () => {
  const input = await sharp({ create }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  expect((await sharp(input).metadata()).exif).toBeDefined();
  const bytes = await cleanImage(input, "image/jpeg");
  expect(bytes!.length).toBeLessThanOrEqual(publicLimit);
  const result = await sharp(bytes).metadata();
  expect(result).toMatchObject({ width: 480, height: 640, format: "webp" });
  expect(result.exif ?? result.iptc ?? result.xmp ?? result.icc ?? result.orientation).toBeUndefined();
  expect(await cleanImage(input, "image/png")).toBeUndefined();
  expect(await cleanImage(input.subarray(0, 40))).toBeUndefined();
  expect(await cleanImage(Buffer.from("<svg/>"))).toBeUndefined();
  expect(await cleanImage(await sharp({ create: { ...create, width: 50 } }).png().toBuffer())).toBeUndefined();
});

it("fetches only when enabled, validates scope again on image requests and honors revocation", async () => {
  const raw = { ...sample, webp: (await fixture).toString("base64") };
  const feed = vi.fn(async () => Response.json({ items: [raw] }));
  vi.stubEnv("SITE_PHOTOS", "");
  expect(await projectPictures(page, feed)).toEqual([]);
  expect(feed).not.toHaveBeenCalled();
  setup();
  expect(await projectPictures(getPage("/")!, feed)).toEqual([]);
  const [item] = await projectPictures(page, feed);
  expect(item?.src).toMatch(/^\/api\/work-photo\?/);
  expect(JSON.stringify(item)).not.toContain(raw.webp);
  const query = new URL(item!.src, local).searchParams;
  expect(await readPicture(query, feed)).toBeInstanceOf(Uint8Array);
  raw.approved = false;
  expect(await readPicture(query, feed)).toBeUndefined();
  expect(await projectPictures(page, feed)).toEqual([]);
  expect(await projectPictures(page, async () => Response.json({ items: [raw, raw] }))).toEqual([]);
  expect(await projectPictures(page, async () => { throw new Error(); })).toEqual([]);
  const oversized = () => Promise.resolve(new Response("x".repeat(415_001)));
  expect(await projectPictures(page, oversized)).toEqual([]);
});

it("lets the owner track weak images without saving arbitrary notes or removing history", () => {
  setup();
  const input = new FormData();
  input.set("action", "flag");
  input.set("path", "/unknown/");
  expect(updateReshoot(input)).toBe(false);
  input.set("path", service);
  expect(updateReshoot(input)).toBe(true);
  expect(updateReshoot(input)).toBe(false);
  expect(reshootList()).toEqual([{ path: service, version: 1 }]);
  expect(activeSlots()).toEqual([]);
  input.set("action", "resolve");
  input.set("version", "1");
  expect(updateReshoot(input)).toBe(true);
  expect(updateReshoot(input)).toBe(false);
  expect(reshootList()).toEqual([]);
});

it("groups later TV installations with the original photos and lists each approval once", async () => {
  setup();
  const tv = "/tv-mounting-in-the-denver-area/";
  const raw = { ...sample, service: tv, webp: (await fixture).toString("base64") };
  const gallery = getPage("/gallery/")!;
  const photos = await projectPictures(gallery, async () => Response.json({ items: [raw, raw] }));
  expect(photos).toHaveLength(1);
  expect(photos[0]?.category).toBe("TV mounting");
  const items = portfolio(gallery, photos);
  expect(items.filter(item => item.category === "TV mounting")).toHaveLength(5);
  expect(items[0]?.source).toBe("crm");
});

it("uses append-only local slots, denies stale withdrawal and no longer serves old URLs", async () => {
  setup();
  const form = new FormData();
  for (const [key, value] of Object.entries({ service, city, kind: "project", action: "add",
    privacyReviewed: "yes", verified: "yes" })) form.set(key, value);
  form.set("photo", new File([new Uint8Array(await fixture)], "discarded.webp", { type: "image/webp" }));
  expect(await saveSlot(form)).toBeUndefined();
  form.set("approved", "yes");
  expect(await saveSlot(form)).toContain("/gallery/");
  const revoke = new FormData();
  for (const [key, value] of Object.entries({ service, city, action: "withdraw", version: "1" })) revoke.set(key, value);
  form.set("kind", "before");
  expect(await saveSlot(form)).toBeUndefined();
  form.set("consent", "yes");
  expect(await saveSlot(form)).toContain("/services/service-areas/centennial/drywall-repair/");
  expect(activeSlots()).toEqual([{ city, service, kind: "before", version: 2, slot: 1 }]);
  expect(slotPictures({ service, city: "Denver" })).toEqual([]);
  const fetcher = vi.fn(async () => Response.json({ items: [] }));
  const [item] = await projectPictures(page, fetcher);
  expect(fetcher).not.toHaveBeenCalled();
  const query = new URL(item!.src, local).searchParams;
  expect(await readPicture(query)).toBeDefined();
  expect(await saveSlot(revoke)).toBeUndefined();
  revoke.set("version", "2");
  expect(await saveSlot(revoke)).toContain(service);
  expect(activeSlots()).toEqual([]);
  expect(await readPicture(query)).toBeUndefined();
  expect(withStore(false, db => db.prepare("SELECT COUNT(*) AS n FROM project_photos").get()?.n)).toBe(3);
});

it("leaves every original intact by default and places the verified example on every matching template", async () => {
  for (const path of paths) {
    const row = getPage(path)!;
    const scope = photoScope(row);
    if (!scope) continue;
    const $ = prepareDocument(row);
    const original = $.html();
    placePictures($, row, []);
    expect($.html() === original, path).toBe(true);
    const picture = present({
      city: "Denver", service: scope.service ?? service, bytes: await fixture, kind: "project",
    }, path, "crm");
    if (row.kind === "city") {
      placePictures($, row, [picture]);
      expect($("[data-crm=photo] img").attr("alt"), path).toBe(picture.alt);
      expect($("[data-crm=photo] [data-full]").attr("data-full"), path).toBe(picture.src);
      expect($('a[href^="/api/work-photo"]')).toHaveLength(0);
    } else {
      const previous = portfolio(row);
      const next = portfolio(row, [picture]);
      expect(next[0], path).toMatchObject(picture);
      expect(next.slice(1), path).toEqual(row.kind === "gallery" ? previous : previous.slice(0, 5));
    }
    expect($("h1").length, path).toBe(1);
  }
}, 30_000);

it("keeps six independently revocable slots and upgrades single-photo storage without losing history", async () => {
  setup();
  const path = "/services/assembly-home-safety/desk-assembly/";
  const group = "/services/assembly-home-safety/";
  const one = getPage(path)!;
  const category = getPage(group)!;
  withStore(true, db => {
    db.exec(`CREATE TABLE project_photos (id INTEGER PRIMARY KEY, service TEXT NOT NULL, city TEXT NOT NULL,
      kind TEXT, enabled INTEGER NOT NULL, photo BLOB, reviewed_at INTEGER NOT NULL)`);
    db.prepare("INSERT INTO project_photos VALUES (1,?,?, 'project',1,?,0)").run(path, city, Buffer.from("old"));
  });
  expect(activeSlots()).toEqual([{ city, service: path, kind: "project", version: 1, slot: 1 }]);
  const original = (await projectPictures(one))[0]!;
  const url = new URL(original.src, local);
  const form = new FormData();
  for (const [key, value] of Object.entries({ service: path, city, kind: "project", action: "add",
    approved: "yes", privacyReviewed: "yes", verified: "yes" })) form.set(key, value);
  for (const slot of ["0", "-1", "2.5", "01", "7", ""]) {
    form.set("slot", slot);
    expect(await saveSlot(form)).toBeUndefined();
  }
  for (let slot = 2; slot <= 6; slot++) {
    const bytes = await sharp({ create: { ...create, background: { r: slot * 30, g: 50, b: 0 } } }).webp().toBuffer();
    form.set("photo", new File([new Uint8Array(bytes)], "sample.webp", { type: "image/webp" }));
    form.set("slot", String(slot));
    expect(await saveSlot(form)).toContain(group);
  }
  expect(activeSlots().map(item => item.slot)).toEqual([6, 5, 4, 3, 2, 1]);
  expect(await projectPictures(one)).toHaveLength(6);
  expect(await projectPictures(category)).toHaveLength(6);
  expect(await readPicture(url.searchParams)).toEqual(Buffer.from("old"));
  expect(slotPictures({ section: "/services/doors-window-screens/" })).toHaveLength(0);
  const revoke = new FormData();
  for (const [key, value] of Object.entries({ service: path, city, action: "withdraw", version: "6", slot: "1" })) {
    revoke.set(key, value);
  }
  expect(await saveSlot(revoke)).toBeUndefined();
  revoke.set("slot", "6");
  expect(await saveSlot(revoke)).toContain(path);
  expect(await projectPictures(one)).toHaveLength(5);
  expect(await readPicture(url.searchParams)).toEqual(Buffer.from("old"));
  expect(await saveSlot(revoke)).toBeUndefined();
  expect(withStore(false, db => db.prepare("SELECT COUNT(*) AS n FROM project_photos").get()?.n)).toBe(7);
});
