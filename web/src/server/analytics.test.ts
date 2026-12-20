import { expect, it, vi } from "vitest";
import { analyticsConfig, eventId, metaEvent, sendMeta } from "./analytics";
import { sourceOf } from "../lib/vendors";

it("defaults to off, separates debug and production and excludes private configuration", () => {
  expect(analyticsConfig({})).toBeNull();
  expect(analyticsConfig({ ANALYTICS_MODE: "debug", GA4_ID: "G-FIXTURE" })).toEqual({ mode: "debug", enhanced: false });
  const production = { SITE_ENV: "production", ANALYTICS_MODE: "enabled" };
  expect(analyticsConfig({ ...production, ANALYTICS_MODE: "debug" })).toBeNull();
  expect(analyticsConfig({ ...production, GTM_ID: "GTM-<script>" })).toBeNull();
  const publicFields = analyticsConfig({ ...production, GTM_ID: "GTM-FIXTURE", GA4_ID: "G-FIXTURE",
    GOOGLE_ADS_ID: "AW-00000", GOOGLE_ADS_ENHANCED: "enabled", CLARITY_ID: "fixture",
    META_PIXEL_ID: "00000", PRIVATE: "discard", CRM_BASE_URL: "https://example.invalid" });
  expect(JSON.parse(JSON.stringify(publicFields))).toEqual({
    mode: "enabled", gtm: "GTM-FIXTURE", ga: "G-FIXTURE", ads: "AW-00000", pixel: "00000",
    enhanced: true, clarity: "fixture",
  });
});

it("keeps source labels separate from click ids, referral codes, full referrers and form values", () => {
  expect(sourceOf({ utmSource: "Newsletter" })).toBe("newsletter");
  expect(sourceOf({ utmSource: "test@example.invalid", partnerCode: "discard" })).toBe("partner");
  expect(sourceOf({ referrer: "https://example.invalid/path" })).toBe("referral");
  expect(sourceOf({ gclid: "discard" })).toBe("google");
  expect(sourceOf({ fbclid: "discard" })).toBe("facebook");
  expect(sourceOf({})).toBe("direct");
});

it("builds an allow-listed conversion event and makes no request in debug, without consent data or credentials", async () => {
  const event = { timestamp: 1234567000, path: "/contact/", eventId: eventId("fixture") };
  const cookie = "discard=ignored; _fbp=fb.1.1234567890000.1234";
  expect(metaEvent(event, cookie)).toEqual({
    event_name: "Lead", event_time: 1234567, event_id: event.eventId, action_source: "website",
    event_source_url: "https://golden-handyman.com/contact/", user_data: { fbp: "fb.1.1234567890000.1234" },
  });
  expect(metaEvent(event, "")).toBeUndefined();
  expect(metaEvent({ ...event, path: "/?email=discard" }, cookie)).toBeUndefined();
  const transport = vi.fn();
  await sendMeta(event, cookie, { ANALYTICS_MODE: "debug" }, transport);
  await sendMeta(event, cookie, { ANALYTICS_MODE: "enabled", SITE_ENV: "production", META_PIXEL_ID: "00000" }, transport);
  expect(transport).not.toHaveBeenCalled();
});
