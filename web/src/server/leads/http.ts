import { eventId, type Conversion } from "../analytics.ts";
import type { Offer } from "../../lib/booking.ts";
import { isIP } from "node:net";
import { InputError, parseSubmission } from "./input.ts";
import { deliver, type Delivery } from "./delivery.ts";
import type { Outbox } from "./queue.ts";

export type IntakeRuntime = {
  queue: Outbox; delivery: Delivery; demo: boolean; trustedProxy: boolean;
  now?: () => number;
  conversion?: (event: Conversion) => void;
  offer?: (path: string) => Promise<Offer | undefined>;
};

const limit = 11 * 1024 * 1024;

export function reply(data: Record<string, unknown>, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

async function decode(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  const mime = type.split(";")[0]?.trim().toLowerCase();
  if (mime !== "multipart/form-data" && mime !== "application/json") throw new InputError("Unsupported form.", 415);
  if (Number(request.headers.get("content-length")) > limit) throw new InputError("Upload too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("Please complete the form.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new InputError("Upload too large.", 413);
    }
    chunks.push(value);
  }
  try {
    const body = Buffer.concat(chunks);
    if (mime === "multipart/form-data") {
      return await new Response(body, { headers: { "content-type": type } }).formData();
    }
    const data = JSON.parse(body.toString("utf8"));
    if (!data || Array.isArray(data) || typeof data !== "object") throw new Error();
    const form = new FormData();
    for (const [key, value] of Object.entries(data)) {
      if (typeof value !== "string" && typeof value !== "number") throw new Error();
      form.set(key, String(value));
    }
    return form;
  } catch {
    throw new InputError("The request could not be read.");
  }
}

export async function receive(request: Request, runtime: IntakeRuntime) {
  const { queue, delivery, demo, trustedProxy, now = Date.now } = runtime;
  try {
    const origin = request.headers.get("origin");
    const target = new URL(request.url);
    const source = origin ? URL.parse(origin) : null;
    // Next can normalize loopback hosts to localhost internally. In a demo,
    // require the exact browser host and port and permit only loopback names.
    const local = demo && !trustedProxy && source && source.protocol === target.protocol &&
      source.port === target.port && source.host === request.headers.get("host") &&
      ["127.0.0.1", "localhost", "[::1]"].includes(source.hostname);
    if (!origin || (!local && origin !== (trustedProxy ? process.env.LEAD_PUBLIC_ORIGIN : target.origin))) {
      return reply({ error: "Invalid request origin." }, 403);
    }
    // Only a reverse proxy configured to replace the header may supply it.
    const address = trustedProxy ? request.headers.get("x-real-ip") : "127.0.0.1";
    if (!address || !isIP(address)) return reply({ error: "Invalid request." }, 403);
    if (!queue.allow(address, now())) return reply({ error: "Please wait a minute and try again." }, 429);
    const form = await decode(request);
    const input = await parseSubmission(form, now());
    if (demo && (!input.lead.email?.toLowerCase().endsWith("@example.invalid") ||
      (input.lead.phone && !/^\+1\d{3}55501\d{2}$/.test(input.lead.phone)))) {
      throw new InputError("Use test@example.invalid and leave the phone blank or use 303-555-0101.");
    }
    const { booking, externalRef: ref } = input.lead;
    function conflict(offer?: Offer) {
      const changed = offer && offer.laborCents !== booking?.laborCents;
      const slots = offer?.slots.filter(slot => changed || slot.start !== booking?.start);
      return reply({
        code: "booking_changed", offer: slots?.length ? { ...offer, slots } : null,
        error: !slots?.length ? "Online time requests are unavailable. Please request an estimate." :
          changed ? "The starting price changed. Review the price and choose a time again." :
            "That time is no longer available. Please choose another window.",
      }, 409);
    }
    if (booking && !queue.status(ref)) {
      const current = await runtime.offer?.(booking.path);
      if (!current || current.path !== booking.path || current.laborCents !== booking.laborCents ||
          !current.slots.some(slot => slot.start === booking.start && slot.end === booking.end &&
            Date.parse(slot.start) > now())) return conflict(current);
    }
    const fresh = queue.enqueue(input, now());
    await deliver(queue, delivery, ref, now, fresh);
    if (booking && queue.rejected(ref)) return conflict(await runtime.offer?.(booking.path));
    const sent = queue.status(ref)?.delivered;
    const measured = form.get("measurement") === "allowed" && request.headers.get("sec-gpc") !== "1";
    const id = measured ? eventId(ref) : undefined;
    if (fresh && id && !demo) {
      try {
        runtime.conversion?.({ eventId: id, path: input.lead.submitPage!, timestamp: now() });
      } catch { /* Analytics must not affect lead delivery. */ }
    }
    return reply({ accepted: true, queued: !sent, demo, eventId: id }, sent ? (fresh ? 201 : 200) : 202);
  } catch (error) {
    if (error instanceof InputError) return reply({ error: error.message }, error.status);
    return reply({ error: "We could not confirm receipt. Retry this request or call us." }, 503);
  }
}
