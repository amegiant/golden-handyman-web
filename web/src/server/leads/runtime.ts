import { Outbox } from "./queue.ts";
import { crmDelivery } from "./delivery.ts";
import { noticeReady } from "./notice.ts";
import type { IntakeRuntime } from "./http.ts";

export function mode(url?: string) {
  if (process.env.LEAD_MODE === "demo" && process.env.SITE_ENV !== "production" && url &&
      ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) return "demo";
  if (process.env.LEAD_MODE === "enabled" && process.env.LEAD_DATA_DIR &&
      process.env.LEAD_DATA_DIR !== ":memory:" && process.env.CRM_SITE_TOKEN && process.env.CRM_BASE_URL &&
      process.env.LEAD_PUBLIC_ORIGIN && process.env.LEAD_TRUST_PROXY === "enabled" &&
      process.env.LEAD_ALERT_SIGNING_KEY !== process.env.CRM_SITE_TOKEN &&
      process.env.LEAD_ALERT_SIGNING_KEY !== process.env.SITE_REFRESH_SECRET &&
      noticeReady(process.env.LEAD_ALERT_URL, process.env.LEAD_ALERT_SIGNING_KEY)) return "ready";
  return "off";
}

let instance: IntakeRuntime | undefined;

export function demoIntake(): IntakeRuntime {
  return {
    demo: true, trustedProxy: false, queue: new Outbox(":memory:"),
    delivery: {
      intake: async () => "demo",
      upload: async () => {},
      alert: async () => {},
    },
  };
}

export function runtimeFor(url?: string): IntakeRuntime | undefined {
  const active = mode(url);
  if (active === "off") return;
  if (instance) return instance;
  if (active === "demo") {
    instance = demoIntake();
  } else {
    const delivery = crmDelivery({
      base: process.env.CRM_BASE_URL!, alertUrl: process.env.LEAD_ALERT_URL!,
      alertSigningKey: process.env.LEAD_ALERT_SIGNING_KEY!,
      authorize: headers => headers.set("Authorization", "Bearer " + process.env.CRM_SITE_TOKEN),
    });
    instance = { demo: false, trustedProxy: true, queue: new Outbox(process.env.LEAD_DATA_DIR!), delivery };
  }
  return instance;
}
