"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FocusEvent, type FormEvent, type ReactNode } from "react";
import { permitted, submitted } from "@/lib/measurement";
import type { Offer } from "@/lib/booking";
import { attributionKeys, firstVisit } from "@/lib/attribution";

type Mode = "waiting" | "off" | "ready" | "demo" | "unreachable";
type Props = { children: ReactNode; label?: string; partner?: boolean; onConflict?: (offer: Offer | null, error: string) => void };

// Chromium can consider a field visible even when the sticky actions cover
// its lower edge. Use the page's scroll padding only for an obscured field.
function showFocusedControl({ target }: FocusEvent<HTMLFormElement>) {
  // The short form opens once and stays open. Its button only sends.
  if (target.type !== "submit") target.closest("[data-short]")?.removeAttribute("data-short");
  const bar = document.querySelector(".mobile-actions")?.getBoundingClientRect();
  if (bar?.height && target.getBoundingClientRect().bottom > bar.top) {
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

export function LeadForm({ children, label = "Request an estimate", partner, onConflict }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const ref = useRef("");
  const started = useRef(0);
  const locked = useRef(false);
  const [mode, setMode] = useState<Mode>("waiting");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const node = form.current;
    if (!node) return;
    const controller = new AbortController();
    let loading = false;
    let timer: number | undefined;
    let observer: IntersectionObserver | undefined;
    function loadConfig() {
      if (loading) return;
      loading = true;
      observer?.disconnect();
      timer = window.setTimeout(() => {
        controller.abort();
        setMode("unreachable");
      }, 10_000);
      fetch("/api/lead", { cache: "no-store", signal: controller.signal, redirect: "error" })
        .then(response => {
          if (!response.ok) throw new Error("Request status unavailable");
          return response.json();
        })
        .then(config => {
          if (controller.signal.aborted) return;
          if (!Number.isSafeInteger(config.startedAt)) throw new Error("Missing request time");
          started.current = config.startedAt;
          setMode(config.mode === "demo" || config.mode === "ready" ? config.mode : "off");
        })
        .catch(() => { if (!controller.signal.aborted) setMode("unreachable"); })
        .finally(() => window.clearTimeout(timer));
    }
    // Focus also covers quick keyboard navigation to an offscreen field.
    if (!attempt && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) loadConfig();
      }, { rootMargin: "320px" });
      observer.observe(node);
      node.addEventListener("focusin", loadConfig, { once: true });
    } else loadConfig();
    return () => {
      node.removeEventListener("focusin", loadConfig);
      observer?.disconnect();
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || (mode !== "demo" && mode !== "ready")) return;
    const form = event.currentTarget;
    if (form.querySelector('[aria-busy="true"], [aria-invalid="true"]')) {
      setError("Finish preparing your photos or choose another file.");
      return;
    }
    const data = new FormData(form);
    const key = "gh-pending:" + location.pathname + ":" + (data.get("intent") || "estimate");
    if (!ref.current) {
      ref.current = crypto.randomUUID();
      try {
        ref.current = sessionStorage.getItem(key) || ref.current;
        sessionStorage.setItem(key, ref.current);
      } catch { /* In-memory retries still share one reference. */ }
    }
    data.set("externalRef", ref.current);
    data.set("startedAt", String(started.current));
    data.set("submitPage", location.pathname);
    if (permitted()) data.set("measurement", "allowed");
    const visit = firstVisit();
    for (const name of [...Object.values(attributionKeys), "landingPage", "referrer"] as const) {
      const value = visit[name];
      if (value) data.set(name, value);
    }
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lead", {
        method: "POST", body: data, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(22_000),
      });
      const result = await response.json();
      if (response.ok && result.accepted) {
        try { sessionStorage.removeItem(key); } catch { /* Storage is optional. */ }
        const name = data.get("intent") === "booking" ? "booking_submit" :
          data.get("intent") === "partner" ? "partner_apply" : "estimate_submit";
        try { await submitted({ name, eventId: result.eventId }, data); } catch { /* The request is already saved. */ }
        const state = result.demo ? "?demo=1" : result.queued ? "?pending=1" : "";
        router.replace("/thank-you/" + (partner && !result.demo ? "?partner=1" : state));
        return;
      }
      if (onConflict && response.status === 409 && result.code === "booking_changed") {
        try { sessionStorage.removeItem(key); } catch { /* No browser storage required. */ }
        ref.current = "";
        onConflict(result.offer, result.error);
      } else setError(typeof result.error === "string" ? result.error : "Check your details and try again.");
    } catch {
      setError("We could not confirm receipt. You can retry this request without creating a second one.");
    }
    locked.current = false;
    setBusy(false);
  }

  return (
    <form data-clarity-mask="true" data-intent={partner ? "partner" : onConflict ? "booking" : "estimate"}
      ref={form} method="dialog" autoComplete="off" aria-label={label} onSubmit={submit}
      onFocus={showFocusedControl} aria-busy={busy}>
      <div className="bot-check" aria-hidden="true">
        <label>Leave this field empty<input name="website" autoComplete="off" tabIndex={-1} /></label>
      </div>
      {children}
      <div className="wide">
        {mode === "demo" && <p className="sample-note">Local test only. Use test@example.invalid{onConflict ? " and a fictional address" : ""}. Optional phone 303-555-0101.</p>}
        {mode === "unreachable" && <div className="request-retry">
          <p role="alert">We could not connect. Your details are still here.</p>
          <button type="button" onClick={() => { setMode("waiting"); setAttempt(value => value + 1); }}>
            Reconnect
          </button>
        </div>}
        {mode === "off" && <p className="sample-note">Online requests are unavailable. Please call or text us.</p>}
        <noscript><p>Please call or text us to {partner ? "discuss a partnership" : "request an estimate"}.</p></noscript>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button" type="submit" disabled={busy || (mode !== "ready" && mode !== "demo")}>
          {busy ? "Saving request…" : label}
        </button>
        {!partner && <p className="confirmation-note">We’ll reply by email. A request does not confirm a price or appointment.</p>}
      </div>
    </form>
  );
}
