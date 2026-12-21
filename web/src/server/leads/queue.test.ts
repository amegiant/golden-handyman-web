import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { Outbox } from "./queue";
import { crmDelivery, deliver, processDue, type Delivery } from "./delivery";
import type { Submission } from "./input";

const open: Outbox[] = [];
function queue(dir = ":memory:") {
  const result = new Outbox(dir);
  open.push(result);
  return result;
}
afterEach(() => { for (const db of open.splice(0)) db.close(); });

const sample = (): Submission => ({
  lead: {
    source: "WEBSITE", externalRef: randomUUID(), receivedAt: new Date(0).toISOString(),
    email: "fixture@example.invalid", message: "Test work", zip: "00000",
    landingPage: "/fixture/", submitPage: "/contact/", partnerCode: "fixture",
  },
  photos: [],
});
const stub = () => ({
  intake: vi.fn(async () => "fixture-job"),
  upload: vi.fn(async () => {}),
  alert: vi.fn(async () => {}),
}) satisfies Delivery;

it("commits before sending and retries the same payload after a restart", async () => {
  const directory = mkdtempSync(join(tmpdir(), "test-outbox-"));
  const first = new Outbox(directory);
  const entry = sample();
  const ref = entry.lead.externalRef;
  first.enqueue(entry, 0);
  expect(statSync(join(directory, "leads.sqlite")).mode & 0o077).toBe(0);
  const target = stub();
  target.intake.mockRejectedValueOnce(new Error("fixture outage"));
  await deliver(first, target, ref, () => 0);
  expect(first.status(ref)?.delivered).toBe(false);
  first.close();
  const second = queue(directory);
  await processDue(second, target, () => 14_999);
  expect(target.intake).toHaveBeenCalledTimes(1);
  await processDue(second, target, () => 15_000);
  expect(second.status(ref)).toEqual({ delivered: true, alerted: false, attempts: 2 });
  expect(target.intake.mock.calls).toEqual([[entry.lead], [entry.lead]]);
  expect(second.enqueue({ ...entry, lead: { ...entry.lead, receivedAt: new Date(20_000).toISOString() } }, 20_000)).toBe(false);
  await deliver(second, target, ref);
  expect(target.intake).toHaveBeenCalledTimes(2);
  expect(() => second.enqueue({ ...entry, lead: { ...entry.lead, zip: "00001" } }, 20_000)).toThrow(/different details/);
});

it("uses leases across processes and recovers an interrupted job without a stale acknowledgement", async () => {
  const directory = mkdtempSync(join(tmpdir(), "test-lease-"));
  const one = queue(directory);
  const two = queue(directory);
  const entry = sample();
  const ref = entry.lead.externalRef;
  one.enqueue(entry, 0);
  const stale = one.claim(ref, 0)!;
  expect(two.claim(ref, 59_999)).toBeUndefined();
  const target = stub();
  await Promise.all([deliver(two, target, ref, () => 60_000), deliver(one, target, ref, () => 60_000)]);
  expect(target.intake).toHaveBeenCalledTimes(1);
  one.finish(stale, 65_000, false);
  expect(one.status(ref)?.delivered).toBe(true);
});

it("retries photos independently and never creates a second job", async () => {
  const db = queue();
  const entry = sample();
  entry.photos.push(new Uint8Array([1, 2, 3]));
  db.enqueue(entry, 0);
  const target = stub();
  target.upload.mockRejectedValueOnce(new Error("fixture upload interrupted"));
  await processDue(db, target, () => 0);
  expect(db.status(entry.lead.externalRef)?.delivered).toBe(false);
  await processDue(db, target, () => 16_000);
  expect(target.intake).toHaveBeenCalledTimes(1);
  expect(target.upload).toHaveBeenCalledTimes(2);
  expect(target.upload).toHaveBeenLastCalledWith("fixture-job", entry.lead.externalRef, entry.photos);
  expect(db.status(entry.lead.externalRef)?.delivered).toBe(true);
});

it("alerts once at 15 minutes and retries the alert separately after an outage", async () => {
  const db = queue();
  const target = stub();
  const entry = sample();
  const ref = entry.lead.externalRef;
  db.enqueue(entry, 0);
  target.intake.mockRejectedValue(new Error("offline"));
  target.alert.mockRejectedValueOnce(new Error("alert unavailable"));
  await processDue(db, target, () => 899_999);
  expect(target.alert).not.toHaveBeenCalled();
  await processDue(db, target, () => 900_000);
  expect(target.alert).toHaveBeenCalledExactlyOnceWith(ref);
  await processDue(db, target, () => 950_000);
  expect(db.status(ref)?.alerted).toBe(false);
  await processDue(db, target, () => 960_000);
  await processDue(db, target, () => 1_020_000);
  expect(target.alert).toHaveBeenCalledTimes(2);
  expect(db.status(ref)?.alerted).toBe(true);
  target.intake.mockResolvedValue("fixture-job");
  await processDue(db, target, () => 2_200_000);
  expect(db.status(ref)?.delivered).toBe(true);
});

it("sends only the CRM request through authorization and an independent, anonymous delay notice", async () => {
  const requests: Request[] = [];
  const authorize = vi.fn((headers: Headers) => headers.set("Authorization", "Bearer offline-only"));
  const key = randomBytes(32);
  const alertUrl = "https://fixture.invalid/notice";
  const target = crmDelivery({
    base: "https://crm.golden-handyman.com", alertUrl, alertSigningKey: key.toString("base64url"), authorize,
  }, async (url, options) => {
    const request = new Request(url, options);
    requests.push(request);
    if (request.url === alertUrl) {
      const signature = request.headers.get("x-notice-signature");
      const receipt = createHmac("sha256", key).update("v1\naccepted\n" + signature).digest("hex");
      return new Response(null, { status: 204, headers: { "X-Notice-Receipt": receipt } });
    }
    return Response.json({ jobId: "fixture-job" });
  });
  const { lead } = sample();
  const id = await target.intake(lead);
  await target.upload(id, lead.externalRef, [new Uint8Array([1])]);
  await target.alert(lead.externalRef);
  expect(authorize).toHaveBeenCalledTimes(2);
  expect(requests.every(r => r.method === "POST" && r.redirect === "error")).toBe(true);
  expect(new URL(requests[0]!.url).pathname).toBe("/api/v1/leads/intake");
  expect(requests[0]!.headers.get("idempotency-key")).toBe(lead.externalRef);
  expect(await requests[0]!.json()).toEqual(lead);
  expect((await requests[1]!.formData()).getAll("photos")).toHaveLength(1);
  for (const request of requests.slice(0, 2)) {
    expect(request.headers.has("x-notice-signature")).toBe(false);
    expect(request.headers.get("authorization")).toBe("Bearer offline-only");
  }
  expect(await requests[2]!.json()).toEqual({ event: "lead_delivery_delayed", thresholdMinutes: 15 });
  expect(requests[2]!.url).toBe(alertUrl);
  expect(requests[2]!.headers.has("authorization")).toBe(false);
});

it("keeps an unsigned success retryable without delaying the CRM retry", async () => {
  const db = queue();
  const entry = sample();
  db.enqueue(entry, 0);
  let notices = 0;
  const target = crmDelivery({
    base: "https://crm.golden-handyman.com", alertUrl: "https://fixture.invalid/notice",
    alertSigningKey: randomBytes(32).toString("base64url"), authorize: () => {},
  }, async url => {
    if (String(url).endsWith("/notice")) {
      notices++;
      return new Response(null, { status: 204 });
    }
    return notices < 2 ? new Response(null, { status: 503 }) : Response.json({ jobId: "fixture-job" });
  });
  await processDue(db, target, () => 900_000);
  expect(db.status(entry.lead.externalRef)).toMatchObject({ alerted: false, delivered: false });
  await processDue(db, target, () => 960_000);
  expect(notices).toBe(2);
  expect(db.status(entry.lead.externalRef)).toMatchObject({ alerted: false, delivered: true });
});
