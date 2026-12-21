import { firstReceipt, forgetReceipts, searchOrigin } from "./google-analytics";
import { firstVisit, pagePath, type Attribution } from "./attribution";
import { listen, permitted, record, type AnalyticsConfig, type Interaction } from "./measurement";

type Tag = ((...values: unknown[]) => void) & {
  queue?: unknown[][]; q?: unknown[][]; callMethod?: (...args: unknown[]) => void;
  push?: Tag; loaded?: boolean; version?: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    fbq?: Tag;
    _fbq?: Tag;
    clarity?: Tag;
  }
}

export function sourceOf(visit: Attribution) {
  if (visit.utmSource && /^[a-z0-9_-]{1,48}$/i.test(visit.utmSource)) return visit.utmSource.toLowerCase();
  return visit.partnerCode ? "partner" : visit.gclid ? "google" : visit.fbclid ? "facebook" :
    visit.referrer ? "referral" : "direct";
}

type Strategy = "afterInteractive" | "lazyOnload";
const pending = new Set<() => void>();

// The public document uses a small module instead of the Next router runtime.
// Keep the same loading phases on both the full and enhanced documents.
function script(url: string, strategy: Strategy = "afterInteractive") {
  const controller = new AbortController();
  const { signal } = controller;
  const cancel = () => controller.abort();
  pending.add(cancel);
  const append = () => {
    pending.delete(cancel);
    if (signal.aborted || !permitted() || location.pathname.startsWith("/admin/")) return;
    const tag = document.createElement("script");
    tag.async = true;
    tag.fetchPriority = "low";
    tag.dataset.strategy = strategy;
    tag.referrerPolicy = "no-referrer";
    tag.src = url;
    document.head.append(tag);
  };
  const idle = () => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(append, { timeout: 2500 });
    else window.setTimeout(append, 50);
  };
  if (strategy === "lazyOnload") {
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { signal, once: true });
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", append, { signal, once: true });
  } else {
    window.setTimeout(append, 0);
  }
}

function google(...values: unknown[]) {
  // The Google tag processes an Arguments object, unlike GTM event objects.
  if (values.length) {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  }
}

function initTags(c: AnalyticsConfig) {
  window.dataLayer ??= [];
  if (c.mode === "debug") return;
  if (c.gtm || c.ga || c.ads) {
    const adPermission = c.ads ? "granted" : "denied";
    google("consent", "default", {
      analytics_storage: "granted", ad_storage: adPermission,
      ad_user_data: adPermission, ad_personalization: "denied",
    });
    google("set", {
      page_location: location.origin + (pagePath(location.pathname) || "/"),
      page_referrer: c.ga ? searchOrigin(document.referrer) : "",
      ...(!c.ads ? { allow_google_signals: false, allow_ad_personalization_signals: false } : {}),
    });
    if (c.gtm) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      script("https://www.googletagmanager.com/gtm.js?id=" + c.gtm);
    }
    if (c.ga || c.ads) {
      google("js", new Date());
      for (const id of [c.ga, c.ads]) if (id) google("config", id, { send_page_view: false });
      script("https://www.googletagmanager.com/gtag/js?id=" + (c.ga || c.ads));
    }
  }
  if (c.pixel) {
    const fb: Tag = (...args) => {
      if (fb.callMethod) fb.callMethod(...args);
      else fb.queue?.push(args);
    };
    fb.push = fb;
    fb.loaded = true;
    fb.version = "2.0";
    fb.queue = [];
    window.fbq = window._fbq = fb;
    fb("consent", "grant");
    fb("set", "autoConfig", false, c.pixel);
    fb("init", c.pixel);
    script("https://connect.facebook.net/en_US/fbevents.js", "lazyOnload");
  }
  if (c.clarity) {
    const clarity: Tag = (...values) => { (clarity.q ??= []).push(values); };
    window.clarity = clarity;
    clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    script("https://www.clarity.ms/tag/" + c.clarity, "lazyOnload");
  }
}

function publish(config: AnalyticsConfig, interaction: Interaction, match?: Record<string, string>) {
  if (!permitted()) return;
  const path = pagePath(location.pathname);
  if (!path || path.startsWith("/admin/")) return;
  const { name, eventId, photoCount } = interaction;
  const service = document.querySelector('main [data-template="service"],main [data-template="city-service"],main [data-template="tv"],main [data-template="brand"]');
  const properties = {
    page_path: path, source: sourceOf(firstVisit()),
    ...(service ? { service_slug: path.split("/").at(-2) } : {}),
    ...(eventId ? { event_id: eventId } : {}),
    ...(photoCount ? { photo_count: photoCount } : {}),
  };
  window.dataLayer?.push({ event: name, ...properties });
  if (config.mode === "debug") return;
  if (config.ga) {
    const request = name === "estimate_submit" || name === "booking_submit";
    // Keep the internal event names for the UI and the legacy GA4 series for
    // the owner. A request sends just one GA event, never a second alias.
    if (!request || firstReceipt(eventId)) {
      const action = request ? "generate_lead" : name === "call_click" ? "phone_click" : name;
      google("event", action, {
        page_location: location.origin + path, page_path: path, send_to: config.ga,
        ...(service ? { service_slug: properties.service_slug } : {}),
        ...(photoCount ? { photo_count: photoCount } : {}),
        ...(request ? { event_id: eventId, lead_type: name === "booking_submit" ? "booking" : "estimate" } : {}),
      });
    }
  }

  const lead = ["estimate_submit", "booking_submit", "partner_apply"].includes(name);
  const label = name === "call_click" ? config.call : name === "booking_submit" ? config.appointment :
    lead ? config.lead : undefined;
  if (config.ads && label) {
    google("event", "conversion", {
      send_to: config.ads + "/" + label,
      ...(eventId ? { transaction_id: eventId } : {}),
      ...(match && config.enhanced ? { user_data: match } : {}),
    });
  }
  if (config.pixel) {
    if (lead) window.fbq?.("track", "Lead", { content_name: name }, { eventID: eventId });
    else if (name === "page_view") window.fbq?.("track", "PageView");
    else window.fbq?.("trackCustom", name, properties);
  }
  if (config.clarity) window.clarity?.("event", name);
}

let stop: (() => void) | undefined;
let endPage: (() => void) | undefined;

export function view() {
  endPage?.();
  if (!stop || !permitted()) return;
  record({ name: "page_view" });
  if (document.querySelector('main :is([data-template="service"],[data-template="city-service"],[data-template="tv"],[data-template="brand"])')) {
    record({ name: "service_view" });
  }
  const sent = new Set<string>();
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const name = entry.target.id === "pick-a-time" ? "booking_slot_view" : "price_view";
      if (!sent.has(name)) record({ name });
      sent.add(name);
      visibility.unobserve(entry.target);
    }
  });
  const watch = () => {
    for (const node of document.querySelectorAll(".booking-link, #pick-a-time, .booking-directory")) visibility.observe(node);
  };
  watch();
  const changes = new MutationObserver(watch);
  const main = document.querySelector("main");
  if (main) changes.observe(main, { childList: true, subtree: true });
  endPage = () => { visibility.disconnect(); changes.disconnect(); };
}

export function enable(config: AnalyticsConfig) {
  if (!permitted() || stop || location.pathname.startsWith("/admin/")) return;
  initTags(config);
  listen((event, match) => {
    try { publish(config, event, match); } catch { /* Tracking must not affect site actions. */ }
  }, config.mode === "enabled" && config.enhanced);
  const started = new WeakSet<HTMLFormElement>();
  function focus(e: FocusEvent) {
    const form = e.target instanceof Element && e.target.closest<HTMLFormElement>('form[data-intent="estimate"]');
    if (!form || started.has(form)) return;
    started.add(form);
    record({ name: "estimate_start" });
  }
  function click(e: MouseEvent) {
    const link = e.target instanceof Element && e.target.closest("a");
    if (!link) return;
    if (link.protocol === "tel:") record({ name: "call_click" });
    else if (link.protocol === "sms:") record({ name: "sms_click" });
    else if (link.matches(".booking-link, .booking-directory a")) record({ name: "book_click" });
  }
  document.addEventListener("click", click, true);
  document.addEventListener("focusin", focus, true);
  stop = () => {
    endPage?.();
    document.removeEventListener("click", click, true);
    document.removeEventListener("focusin", focus, true);
    listen();
  };
  view();
}

export function revoke() {
  forgetReceipts();
  for (const cancel of pending) cancel();
  pending.clear();
  stop?.();
  stop = undefined;
  google("consent", "update", {
    analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  });
  window.fbq?.("consent", "revoke");
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
}
