import { leadPhone, validLeadEmail } from "./lead-contact";

export type AnalyticsConfig = {
  mode: "debug" | "enabled";
  gtm?: string;
  ga?: string;
  ads?: string;
  lead?: string;
  call?: string;
  appointment?: string;
  pixel?: string;
  clarity?: string;
  enhanced: boolean;
};

export type EventName = "page_view" | "service_view" | "call_click" | "sms_click" | "estimate_start" |
  "estimate_submit" | "booking_slot_view" | "booking_submit" | "photo_upload" | "partner_apply" |
  "price_view" | "book_click";

export type Interaction = {
  name: EventName;
  eventId?: string;
  photoCount?: number;
};

export type Permission = "declined" | "allowed" | "enhanced";
export const preferenceKey = "gh-measurement-v1";
let fallback: Permission | undefined;

export function preference(): Permission | undefined {
  try {
    const value = localStorage.getItem(preferenceKey);
    if (value === "allowed" || value === "declined" || value === "enhanced") return value;
  } catch { /* Storage may be unavailable. */ }
  return fallback;
}

export function choose(permission: Permission) {
  fallback = permission;
  try { localStorage.setItem(preferenceKey, permission); } catch { /* Keep this page's choice. */ }
}

export function permitted() {
  if (typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return false;
  const value = preference();
  return value === "allowed" || value === "enhanced";
}

type Listener = (event: Interaction, match?: Record<string, string>) => void;
let sink: Listener | undefined;
let matchEnabled = false;
export function listen(listener?: Listener, enhanced = false) {
  sink = listener;
  matchEnabled = enhanced;
}

export function record(event: Interaction) {
  if (permitted()) sink?.(event);
}

export async function submitted(event: Interaction, form: FormData) {
  if (!permitted() || !sink) return;
  // Only opted-in enhanced conversions may use a normalized digest. Never
  // read the address, free text, file names or photo contents for analytics.
  let match: Record<string, string> | undefined;
  if (matchEnabled && preference() === "enhanced") {
    try {
      // Match only the chosen reply method, even when both fields are present.
      const email = form.get("reply") === "Email";
      const contact = String(form.get(email ? "email" : "phone") ?? "").trim().toLowerCase();
      const value = email ? contact.replace(/^([^@]+)@(gmail|googlemail)\.com$/, (_, user: string, host: string) =>
        user.replaceAll(".", "") + "@" + host + ".com") : leadPhone(contact);
      if (value && (!email || validLeadEmail(value))) {
        const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
        const hash = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
        match = { [email ? "sha256_email_address" : "sha256_phone_number"]: hash };
      }
    } catch { /* Matching is optional. */ }
  }
  if (permitted()) sink?.(event, preference() === "enhanced" ? match : undefined);
}
