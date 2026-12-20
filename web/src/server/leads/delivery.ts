import type { Lead } from "./input.ts";
import type { Outbox } from "./queue.ts";

export class WindowConflict extends Error {}

export type Delivery = {
  intake(lead: Lead): Promise<string>;
  upload(jobId: string, ref: string, photos: Uint8Array[]): Promise<void>;
  alert(ref: string): Promise<void>;
};

export async function deliver(queue: Outbox, target: Delivery, ref: string, now = Date.now, interactive = false) {
  const item = queue.claim(ref, now());
  if (!item) return;
  let delivered = false;
  try {
    let id = item.jobId;
    if (!id) {
      try {
        id = await target.intake(item.lead);
      } catch (error) {
        if (!(error instanceof WindowConflict) || !item.lead.booking) throw error;
        if (interactive && item.attempts === 1) {
          queue.rejectWindow(ref, item.lease);
          return;
        }
        // A saved offline request may outlive its preferred window. Keep the
        // request, but ask for a callback and never assign a different slot.
        const { booking, ...lead } = item.lead;
        id = await target.intake({
          ...lead,
          message: lead.message + "\nRequested window unavailable (" + booking.start + "). Please arrange another time.",
        });
      }
    }
    if (!id || !queue.acknowledge(ref, item.lease, id)) return;
    if (item.photos.length) await target.upload(id, ref, item.photos);
    delivered = true;
  } catch {
    // Do not log credentials, the upstream response, client data or photos.
    // The durable job keeps the original externalRef and next retry time.
  } finally {
    queue.finish(item, now(), delivered);
  }
}

export async function processDue(queue: Outbox, target: Delivery, now = Date.now) {
  for (const ref of queue.due(now(), true)) {
    if (!queue.claimAlert(ref, now())) continue;
    try {
      await target.alert(ref);
      queue.markAlerted(ref, now());
    } catch {
      // The alert lease expires separately from the delivery lease.
    }
  }
  for (const ref of queue.due(now())) await deliver(queue, target, ref, now);
}

type Config = { base: string; authorize(headers: Headers): void; alertUrl: string };

export function crmDelivery(config: Config, transport = fetch): Delivery {
  const url = new URL(config.base);
  const hook = new URL(config.alertUrl);
  if (url.origin !== config.base || url.origin !== "https://crm.golden-handyman.com" ||
      hook.protocol !== "https:" || hook.username || hook.password || hook.hash) throw new Error("Invalid delivery configuration");

  function post(endpoint: string, body: string | FormData, id: string, crm: boolean) {
    const headers = new Headers({ "Idempotency-Key": id });
    if (crm) config.authorize(headers);
    if (typeof body === "string") headers.set("Content-Type", "application/json");
    return transport(endpoint, {
      method: "POST", body, headers, cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(6500),
    });
  }

  return {
    async intake(lead) {
      const response = await post(url.origin + "/api/v1/leads/intake", JSON.stringify(lead), lead.externalRef, true);
      if (lead.booking && [409, 422].includes(response.status)) {
        const details = await response.json();
        if ((details?.error?.code ?? details?.code) === "invalid_window") throw new WindowConflict();
      }
      if (!response.ok) throw new Error("Intake unavailable");
      const data = await response.json();
      if (typeof data?.jobId !== "string" || !/^[\w-]{1,120}$/.test(data.jobId)) throw new Error("Missing receipt");
      return data.jobId;
    },
    async upload(jobId, ref, photos) {
      const form = new FormData();
      photos.forEach((b, i) => form.append("photos", new Blob([new Uint8Array(b)], { type: "image/jpeg" }), "project-" + (i + 1) + ".jpg"));
      const response = await post(url.origin + "/api/v1/leads/" + encodeURIComponent(jobId) + "/photos", form, ref + "-photos", true);
      if (!response.ok) throw new Error("Upload unavailable");
      await response.body?.cancel();
    },
    async alert(ref) {
      const response = await post(hook.href, JSON.stringify({
        event: "lead_delivery_delayed", thresholdMinutes: 15,
      }), ref + "-delay", false);
      if (!response.ok) throw new Error("Alert unavailable");
      await response.body?.cancel();
    },
  };
}
