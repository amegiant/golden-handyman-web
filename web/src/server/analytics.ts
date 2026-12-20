import { createHash } from "node:crypto";
import { business } from "../config/business.ts";
import type { AnalyticsConfig } from "../lib/measurement.ts";
import { pagePath } from "../lib/attribution.ts";

type Env = Record<string, string | undefined>;
function clean(value: string | undefined, pattern: RegExp) {
  return value && pattern.test(value) ? value : undefined;
}

export function analyticsConfig(env: Env = process.env): AnalyticsConfig | null {
  if (env.ANALYTICS_MODE === "debug" && env.SITE_ENV !== "production") {
    return { mode: "debug", enhanced: false };
  }
  if (env.ANALYTICS_MODE !== "enabled" || env.SITE_ENV !== "production") return null;
  const label = /^[A-Za-z0-9_-]{1,90}$/;
  const ads = clean(env.GOOGLE_ADS_ID, /^AW-[0-9]{4,20}$/);
  const config: AnalyticsConfig = {
    mode: "enabled",
    gtm: clean(env.GTM_ID, /^GTM-[A-Z0-9]{4,20}$/),
    ga: clean(env.GA4_ID, /^G-[A-Z0-9]{4,20}$/),
    ads, lead: clean(env.GOOGLE_ADS_LEAD_LABEL, label),
    call: clean(env.GOOGLE_ADS_CALL_LABEL, label),
    appointment: clean(env.GOOGLE_ADS_BOOKING_LABEL, label),
    pixel: clean(env.META_PIXEL_ID, /^\d{5,24}$/),
    clarity: clean(env.CLARITY_ID, /^[a-z0-9]{4,24}$/),
    enhanced: !!ads && env.GOOGLE_ADS_ENHANCED === "enabled",
  };
  return config.gtm || config.ga || config.ads || config.pixel || config.clarity ? config : null;
}

export function eventId(ref: string) {
  return createHash("sha256").update("lead-event|" + ref).digest("hex").slice(0, 32);
}

export type Conversion = { eventId: string; path: string; timestamp: number };

export function metaEvent(event: Conversion, cookies: string) {
  const path = pagePath(event.path);
  const fbp = cookies.split(";").map(c => c.trim()).find(c => c.startsWith("_fbp="))?.slice(5);
  if (!path || !fbp || !/^fb\.\d{1,2}\.\d{13}\.\d{1,24}$/.test(fbp)) return;
  return {
    event_name: "Lead", event_id: event.eventId, event_time: Math.floor(event.timestamp / 1000),
    action_source: "website", event_source_url: business.origin + path, user_data: { fbp },
  };
}

export async function sendMeta(event: Conversion, cookies: string, env: Env = process.env, transport = fetch) {
  const config = analyticsConfig(env);
  const data = metaEvent(event, cookies);
  const version = clean(env.META_GRAPH_VERSION, /^v\d{1,3}\.\d$/);
  if (!data || !config?.pixel || config.mode !== "enabled" || !env.META_CAPI_TOKEN || !version) return;
  try {
    const result = await transport("https://graph.facebook.com/" + version + "/" + config.pixel + "/events", {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(2500),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.META_CAPI_TOKEN },
      body: JSON.stringify({ data: [data] }),
    });
    await result.body?.cancel();
    return result.ok;
  } catch {
    return false;
  }
}
