import type { Booking } from "../../lib/booking.ts";
import { leadPhone, validLeadEmail } from "../../lib/lead-contact.ts";
import sharp from "sharp";
import { attributionKeys, pagePath, safeCampaign, safeReferrer, type Attribution } from "../../lib/attribution.ts";

export type Lead = Attribution & {
  externalRef: string;
  receivedAt: string;
  source: "WEBSITE" | "REFERRAL";
  name?: string;
  phone?: string;
  email?: string;
  zip?: string;
  partnerApplication?: { company: string; activity: string; properties: number };
  message: string;
  address?: string;
  booking?: Booking;
};
export type Submission = { lead: Lead; photos: Uint8Array[] };

export class InputError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function field(form: FormData, key: string, limit: number, required = false) {
  const raw = form.getAll(key);
  const value = raw[0] ?? "";
  if (raw.length > 1 || typeof value !== "string" || value.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)) {
    throw new InputError("Check the details and try again.");
  }
  if (required && !value.trim()) throw new InputError("Please complete all required fields.");
  return value.trim();
}

function attribution(form: FormData) {
  const result: Attribution = {};
  for (const key of Object.values(attributionKeys)) {
    const clean = safeCampaign(key, field(form, key, 250));
    if (clean) result[key] = clean;
  }
  result.landingPage = pagePath(field(form, "landingPage", 300));
  result.submitPage = pagePath(field(form, "submitPage", 300, true));
  if (!result.submitPage) throw new InputError("Please reload the page.");
  result.referrer = safeReferrer(field(form, "referrer", 300));
  return result;
}

export function checkMetadata(form: FormData, now: number) {
  const externalRef = field(form, "externalRef", 36, true);
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(externalRef) ||
      field(form, "website", 500)) throw new InputError("Please reload the page and try again.");
  const elapsed = now - Number(field(form, "startedAt", 16, true));
  if (!Number.isSafeInteger(elapsed) || elapsed < 1500 || elapsed > 86_400_000) {
    throw new InputError("Please take a moment to review your details and try again.");
  }
  return externalRef;
}

async function readPhotos(form: FormData) {
  const photos: Uint8Array[] = [];
  const uploads = form.getAll("photos").filter(file => !(file instanceof File && !file.size && !file.name));
  if (uploads.length > 5) throw new InputError("Choose up to five photos.");
  for (const file of uploads) {
    if (typeof file === "string" || !file.size || file.size > 2 * 1024 * 1024) {
      throw new InputError("Use photos up to 2 MB after compression.", 413);
    }
    try {
      const image = sharp(await file.arrayBuffer(), { limitInputPixels: 16_000_000, failOn: "warning" });
      const metadata = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format) ||
          "image/" + metadata.format !== file.type || (metadata.pages ?? 1) > 1) throw new Error();
      const bytes = await image.autoOrient().resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 84 }).toBuffer();
      if (bytes.length > 2 * 1024 * 1024) throw new Error();
      photos.push(bytes);
    } catch {
      throw new InputError("Choose a valid JPEG, PNG or WebP photo.");
    }
  }
  return photos;
}

export async function parseSubmission(form: FormData, now: number): Promise<Submission> {
  const externalRef = checkMetadata(form, now);
  const email = field(form, "email", 254, true);
  if (!validLeadEmail(email)) throw new InputError("Enter a valid email address.");
  const number = field(form, "phone", 25);
  const phone = leadPhone(number);
  if (number && !phone) throw new InputError("Enter a US phone number or leave this field blank.");
  const reply = field(form, "reply", 10, true);
  if (reply !== "Email" && !(phone && (reply === "Call" || reply === "SMS"))) {
    throw new InputError("Choose Email or enter a US phone number for Call or SMS.");
  }
  const zip = field(form, "zip", 5) || undefined;
  const name = field(form, "name", 100).replace(/\s+/g, " ") || undefined;
  const intent = field(form, "intent", 20);
  const booking = intent === "booking";
  const partner = intent === "partner";
  if (intent && !booking && !partner) throw new InputError("Check the request type.");
  const message = field(form, "message", partner ? 1500 : 4000, !booking) || "Preferred visit requested.";
  const service = field(form, "service", 180) || field(form, "work", 180);
  if ((!partner || zip) && !/^\d{5}$/.test(zip ?? "")) throw new InputError("Enter a five-digit ZIP code.");

  const source = attribution(form);
  const details = [
    message, service && "Work requested: " + service.replace(/\s+/g, " "),
    "Reply by " + reply, "Submitted from " + source.submitPage,
  ].filter(Boolean).join("\n");
  const lead: Lead = {
    source: "WEBSITE", externalRef, receivedAt: new Date(now).toISOString(),
    phone, email, zip, name, message: details, ...source,
  };
  if (partner) {
    const company = field(form, "company", 120, true).replace(/\s+/g, " ");
    const count = field(form, "properties", 7, true);
    if (source.submitPage !== "/partners/" || !/^\d{1,7}$/.test(count) || form.has("photos")) {
      throw new InputError("Check your company and number of properties.");
    }
    lead.source = "REFERRAL";
    lead.partnerApplication = { company, activity: message, properties: Number(count) };
    lead.message = ["Partnership request", "Company: " + company, "Properties: " + Number(count), details].join("\n");
  }
  if (booking) {
    const address = field(form, "address", 250, true).replace(/\s+/g, " ");
    if (address.length < 5 || !/\p{L}/u.test(address)) {
      throw new InputError("Enter the full service address.");
    }
    const start = field(form, "start", 24, true);
    const end = field(form, "end", 24, true);
    const laborCents = Number(field(form, "laborCents", 16, true));
    if (!(Date.parse(start) < Date.parse(end)) || !Number.isSafeInteger(laborCents) || laborCents <= 0) {
      throw new InputError("Choose an available time.");
    }
    lead.address = address;
    lead.booking = { path: source.submitPage!, laborCents, start, end };
  }
  return { lead, photos: await readPhotos(form) };
}
