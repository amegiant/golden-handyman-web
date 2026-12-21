import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import sharp from "sharp";
import { receive, type IntakeRuntime } from "./http";
import { Outbox } from "./queue";
import { parseSubmission, type Lead } from "./input";
import { landing } from "../../lib/attribution";
import { processDue, WindowConflict, crmDelivery } from "./delivery";

const origin = "http://127.0.0.1:3000";
const initial = Date.UTC(2026, 0, 10);
const fixture = () => ({
  externalRef: randomUUID(), reply: "Email", email: "test@example.invalid", startedAt: String(initial - 5000),
  zip: "00000", landingPage: "/fixture/", submitPage: "/contact/", message: "Fixture details",
});
const databases: Outbox[] = [];
function setup() {
  const queue = new Outbox(":memory:");
  databases.push(queue);
  let time = initial;
  return {
    queue, demo: false, trustedProxy: false, now: () => time, advance(ms: number) { time += ms; },
    delivery: {
      intake: vi.fn(async (lead: Lead) => lead.externalRef),
      upload: vi.fn(async () => {}), alert: vi.fn(async () => {}),
    },
  };
}
afterEach(() => { for (const queue of databases.splice(0)) queue.close(); });

function send(runtime: IntakeRuntime, fields: object, headers: Record<string, string> = {}) {
  const multipart = fields instanceof FormData;
  const request = new Request(origin + "/api/lead", {
    method: "POST", headers: { origin, ...(multipart ? {} : { "content-type": "application/json" }), ...headers },
    body: multipart ? fields : JSON.stringify(fields),
  });
  return receive(request, runtime);
}

it("captures only allowed fields and stores a single stable receipt", async () => {
  const runtime = setup();
  const visit = landing(new URL(origin + "/fixture/?utm_source=demo&utm_medium=search&utm_campaign=test&utm_term=job" +
    "&utm_content=link&gclid=abc&fbclid=xyz&ref=sample&private=discard"), "https://example.invalid/secret-path?remove=1");
  const fields = { ...fixture(), ...visit, source: "UNTRUSTED", rawPayload: "discard" };
  const first = await send(runtime, fields);
  expect(first.status).toBe(201);
  expect(await first.json()).toEqual({ accepted: true, queued: false, demo: false });
  expect(first.headers.get("cache-control")).toBe("no-store");
  expect((await send(runtime, fields)).status).toBe(200);
  expect((await send(runtime, { ...fields, message: "Different" })).status).toBe(409);
  expect(runtime.delivery.intake).toHaveBeenCalledTimes(1);
  const payload = runtime.delivery.intake.mock.calls[0]![0];
  expect(payload).toMatchObject({
    source: "WEBSITE", email: "test@example.invalid", externalRef: fields.externalRef,
    landingPage: "/fixture/", submitPage: "/contact/", referrer: "https://example.invalid",
    utmSource: "demo", utmMedium: "search", utmCampaign: "test", utmTerm: "job", utmContent: "link",
    gclid: "abc", fbclid: "xyz", partnerCode: "sample",
  });
  expect(JSON.stringify(payload)).not.toMatch(/discard|secret-path|UNTRUSTED/);
});

it("acknowledges an outage only after durable enqueue and replays the same externalRef", async () => {
  const runtime = setup();
  const fields = { ...fixture(), phone: "(303) 555-0101", reply: "SMS" };
  runtime.delivery.intake.mockRejectedValueOnce(new Error("mock unavailable"));
  const queued = await send(runtime, fields);
  expect(queued.status).toBe(202);
  expect(await queued.json()).toEqual({ accepted: true, queued: true, demo: false });
  expect((await send(runtime, fields)).status).toBe(202);
  expect(runtime.delivery.intake).toHaveBeenCalledTimes(1);
  runtime.advance(15_001);
  await processDue(runtime.queue, runtime.delivery, runtime.now);
  const calls = runtime.delivery.intake.mock.calls;
  expect(calls[0]![0]).toEqual(calls[1]![0]);
  expect(calls[1]![0].phone).toBe("+13035550101");
  expect(calls[1]![0].email).toBe("test@example.invalid");
  expect(runtime.queue.status(fields.externalRef)?.delivered).toBe(true);
});

it("does not acknowledge a failed local write or expose its exception", async () => {
  const runtime = setup();
  vi.spyOn(runtime.queue, "enqueue").mockImplementation(() => { throw new Error("private fixture"); });
  const response = await send(runtime, fixture());
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private fixture");
  expect(runtime.delivery.intake).not.toHaveBeenCalled();
});

it.each([
  { website: "bot" }, { email: "not-an-email" }, { reply: "Call" }, { zip: "x" }, { name: "a".repeat(101) },
  { startedAt: String(initial) }, { startedAt: "bad" }, { startedAt: "1" }, { externalRef: "bad" },
  { submitPage: "//example.invalid/" }, { message: "" }, { message: "x".repeat(4001) },
])("rejects bad submissions without creating a job %#", async fields => {
  const runtime = setup();
  expect((await send(runtime, { ...fixture(), ...fields })).status).toBe(400);
  expect(runtime.delivery.intake).not.toHaveBeenCalled();
});

it("bounds origin, body, content type and request rate while ignoring spoofed forwarding headers", async () => {
  const runtime = setup();
  expect((await send(runtime, fixture(), { origin: "https://other.invalid" })).status).toBe(403);
  expect((await send(runtime, fixture(), { "content-length": "12000000" })).status).toBe(413);
  expect((await send(runtime, fixture(), { "content-type": "text/plain" })).status).toBe(415);
  for (let i = 0; i < 4; i++) expect((await send(runtime, fixture())).status).toBe(201);
  expect((await send(runtime, fixture(), { "x-real-ip": "192.0.2.1" })).status).toBe(429);
  runtime.advance(60_000);
  expect((await send(runtime, fixture())).status).toBe(201);
});

it("accepts image bytes only, re-encodes them and rejects repeated or oversized fields", async () => {
  const form = new FormData();
  for (const [key, value] of Object.entries(fixture())) form.set(key, value);
  const image = await sharp({ create: { width: 2000, height: 800, channels: 3, background: "#fc3" } })
    .withMetadata().png().toBuffer();
  form.set("photos", new Blob([new Uint8Array(image)], { type: "image/png" }), "input.png");
  const submission = await parseSubmission(form, initial);
  const metadata = await sharp(submission.photos[0]).metadata();
  expect(metadata).toMatchObject({ width: 1600, height: 640, format: "jpeg" });
  expect(metadata.exif || metadata.xmp || metadata.iptc).toBeUndefined();
  const runtime = setup();
  expect((await send(runtime, form)).status).toBe(201);
  expect(runtime.delivery.upload).toHaveBeenCalledTimes(1);
  form.set("photos", new Blob(["not a photo"], { type: "image/png" }));
  await expect(parseSubmission(form, initial)).rejects.toThrow(/valid JPEG/);
  form.set("photos", new Blob([new Uint8Array(2 * 1024 * 1024 + 1)], { type: "image/jpeg" }));
  await expect(parseSubmission(form, initial)).rejects.toMatchObject({ status: 413 });
  for (let i = 0; i < 5; i++) form.append("photos", new Blob(["invalid"]));
  await expect(parseSubmission(form, initial)).rejects.toThrow(/up to five/);
  form.append("zip", "00000");
  await expect(parseSubmission(form, initial)).rejects.toThrow(/details/);
});

const slots = [1, 3].map(hour => ({
  start: new Date(initial + hour * 3600_000).toISOString(), end: new Date(initial + (hour + 2) * 3600_000).toISOString(),
  label: "Fixture " + hour,
}));
const offer = { path: "/services/fixture/", laborCents: 123, slots };
const booking = () => ({
  ...fixture(), intent: "booking", phone: "303-555-0101", reply: "SMS", address: "Fixture street",
  ...slots[0]!, laborCents: 123, submitPage: offer.path,
});

const partner = () => ({ ...fixture(), intent: "partner", submitPage: "/partners/",
  company: "Fixture", properties: "0" });
for (const [type, sample] of Object.entries({ estimate: fixture, booking, partner })) {
  it(type + " requires email even with a phone and accepts email alone", async () => {
    const runtime = { ...setup(), offer: vi.fn(async () => offer) };
    const data = { ...sample(), reply: "Email", phone: undefined };
    for (const email of [undefined, "    ", "bad@address", "a..b@example.invalid"]) {
      const request = { ...data, email, phone: "303-555-0101", reply: "Call" };
      expect((await send(runtime, request)).status).toBe(400);
    }
    expect(runtime.delivery.intake).not.toHaveBeenCalled();
    expect(runtime.queue.status(data.externalRef)).toBeUndefined();
    expect((await send(runtime, data)).status).toBe(201);
    const payload = runtime.delivery.intake.mock.calls[0]![0];
    expect(payload.email).toBe(data.email);
    expect(payload.phone).toBeUndefined();
    expect(payload.message).toContain("Reply by Email");
  });

  it(type + " checks optional numbers and respects the requested reply method", async () => {
    const runtime = { ...setup(), offer: vi.fn(async () => offer) };
    for (const reply of ["Call", "SMS"]) {
      expect((await send(runtime, { ...sample(), reply, phone: "" })).status).toBe(400);
    }
    expect((await send(runtime, { ...sample(), reply: "Email", phone: "bad" })).status).toBe(400);
    for (const reply of ["Call", "SMS"]) {
      const data = { ...sample(), reply, phone: "+1 (303) 555-0101" };
      expect((await send(runtime, data)).status).toBe(201);
      const last = runtime.delivery.intake.mock.calls.at(-1)![0];
      expect(last.email).toBe(data.email);
      expect(last.phone).toBe("+13035550101");
      expect(last.message).toContain("Reply by " + reply);
    }
  });
}

it("keeps both fields synthetic in the local demo and rejects duplicate multipart emails", async () => {
  const runtime = { ...setup(), demo: true };
  expect((await send(runtime, { ...fixture(), phone: "303-555-0150", email: "demo@example.org" })).status).toBe(400);
  expect((await send(runtime, { ...fixture(), phone: "303-555-0200" })).status).toBe(400);
  const fields = new FormData();
  for (const [name, value] of Object.entries(fixture())) fields.append(name, value);
  fields.append("email", "second@example.invalid");
  expect((await send(runtime, fields)).status).toBe(400);
  expect(runtime.delivery.intake).not.toHaveBeenCalled();
  expect((await send(runtime, { ...fixture(), phone: "303-555-0150" })).status).toBe(201);
});

it("validates email, address, price and time before saving and passes the verified window", async () => {
  const runtime = { ...setup(), offer: vi.fn(async () => offer) };
  const fields = booking();
  expect((await send(runtime, { ...fields, email: "", reply: "SMS" })).status).toBe(400);
  expect((await send(runtime, { ...fields, address: "" })).status).toBe(400);
  expect((await send(runtime, { ...fields, laborCents: 999 })).status).toBe(409);
  const taken = await send(runtime, { ...fields, start: new Date(initial).toISOString() });
  expect(taken.status).toBe(409);
  expect(await taken.json()).toMatchObject({ code: "booking_changed", offer });
  expect(runtime.queue.status(fields.externalRef)).toBeUndefined();
  expect((await send(runtime, fields)).status).toBe(201);
  expect((await send(runtime, fields)).status).toBe(200);
  expect(runtime.delivery.intake).toHaveBeenCalledTimes(1);
  expect(runtime.delivery.intake.mock.calls[0]![0]).toMatchObject({
    booking: { path: offer.path, laborCents: 123, start: fields.start, end: fields.end },
    address: fields.address, phone: "+13035550101", email: fields.email,
  });
});

it("returns alternatives on a last-second CRM conflict, even on replay, with no orphaned retry", async () => {
  const runtime = { ...setup(), offer: async () => offer };
  const fields = booking();
  runtime.delivery.intake.mockRejectedValueOnce(new WindowConflict());
  for (let i = 0; i < 2; i++) {
    const response = await send(runtime, fields);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "booking_changed", offer: { slots: slots.slice(1) } });
  }
  runtime.advance(1_000_000);
  await processDue(runtime.queue, runtime.delivery, runtime.now);
  expect(runtime.delivery.intake).toHaveBeenCalledTimes(1);
  expect(runtime.delivery.alert).not.toHaveBeenCalled();
  expect((await send(runtime, { ...booking(), ...slots[1]! })).status).toBe(201);
});

it("keeps an already accepted request when its preference expires during an outage", async () => {
  const runtime = { ...setup(), offer: async () => offer };
  const fields = booking();
  runtime.delivery.intake.mockRejectedValueOnce(new Error("Offline")).mockRejectedValueOnce(new WindowConflict());
  expect((await send(runtime, fields)).status).toBe(202);
  runtime.advance(16_000);
  await processDue(runtime.queue, runtime.delivery, runtime.now);
  const last = runtime.delivery.intake.mock.calls.at(-1)![0];
  expect(last.externalRef).toBe(fields.externalRef);
  expect(last.booking).toBeUndefined();
  expect(last.message).toContain("arrange another time");
  expect(runtime.queue.status(fields.externalRef)?.delivered).toBe(true);
});

it("distinguishes an unavailable window from unrelated upstream failures", async () => {
  const target = crmDelivery({
    base: "https://crm.golden-handyman.com", alertUrl: "https://fixture.invalid/notice", authorize: () => {},
    alertSigningKey: randomBytes(32).toString("base64url"),
  }, async () => Response.json({ error: { code: "invalid_window" } }, { status: 422 }));
  const runtime = { ...setup(), offer: async () => offer };
  runtime.delivery.intake.mockImplementation(target.intake);
  expect((await send(runtime, booking())).status).toBe(409);
  expect((await send(runtime, fixture())).status).toBe(202);
});

it("measures one accepted request only with consent, never sharing contact data with the callback", async () => {
  const runtime = { ...setup(), conversion: vi.fn() };
  const fields = { ...fixture(), measurement: "allowed" };
  expect((await send(runtime, fixture())).status).toBe(201);
  expect((await send(runtime, { ...fixture(), measurement: "allowed" }, { "sec-gpc": "1" })).status).toBe(201);
  expect((await send(runtime, { ...fields, zip: "" })).status).toBe(400);
  expect(runtime.conversion).not.toHaveBeenCalled();
  const response = await (await send(runtime, fields)).json();
  expect(response.eventId).toMatch(/^[a-f0-9]{32}$/);
  expect(await (await send(runtime, fields)).json()).toEqual(response);
  expect(runtime.conversion).toHaveBeenCalledExactlyOnceWith({
    path: "/contact/", eventId: response.eventId, timestamp: initial,
  });
  runtime.conversion.mockImplementationOnce(() => { throw new Error("optional service unavailable"); });
  expect((await send(runtime, { ...fixture(), measurement: "allowed" })).status).toBe(201);
});

it("delivers the partnership type and referral code, independently from ordinary website attribution", async () => {
  const runtime = setup();
  const fields = { ...fixture(), intent: "partner", submitPage: "/partners/", zip: undefined,
    company: "Fixture company", properties: "0", partnerCode: "sample", source: "WEBSITE" };
  for (const invalid of [{ company: "  " }, { properties: "-1" }, { properties: "2.3" }, { submitPage: "/contact/" }]) {
    expect((await send(runtime, { ...fields, ...invalid })).status).toBe(400);
  }
  expect(runtime.delivery.intake).not.toHaveBeenCalled();
  expect((await send(runtime, fields)).status).toBe(201);
  expect((await send(runtime, { ...fixture(), partnerCode: "sample", source: "REFERRAL" })).status).toBe(201);
  const [application, lead] = runtime.delivery.intake.mock.calls.map(call => call[0]);
  expect(application).toMatchObject({
    source: "REFERRAL", partnerCode: "sample", email: fields.email,
    partnerApplication: { company: fields.company, activity: fields.message, properties: 0 },
  });
  expect(application?.zip).toBeUndefined();
  expect(lead?.source).toBe("WEBSITE");
  expect(lead?.partnerCode).toBe("sample");
  expect(lead?.partnerApplication).toBeUndefined();
});
