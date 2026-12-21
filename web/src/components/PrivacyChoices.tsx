"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { choose, permitted, preference, preferenceKey, type AnalyticsConfig, type Permission } from "@/lib/measurement";

export function PrivacyChoices() {
  const path = usePathname();
  const [config, setConfig] = useState<AnalyticsConfig | null>(null);
  const [visible, setVisible] = useState(false);
  const [enhanced, setEnhanced] = useState(false);
  const active = useRef(false);

  useEffect(() => {
    if (location.pathname.startsWith("/admin/")) return;
    const controller = new AbortController();
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) {
      choose("declined");
      return;
    }
    fetch("/api/analytics", { signal: controller.signal, cache: "no-store", redirect: "error" })
      .then(response => response.json())
      .then(({ config }: { config: AnalyticsConfig | null }) => {
        if (!config || controller.signal.aborted) return;
        setConfig(config);
        setVisible(!preference());
        setEnhanced(config.enhanced && preference() === "enhanced");
        if (permitted()) {
          return import("@/lib/vendors").then(tags => {
            if (!controller.signal.aborted && permitted()) {
              tags.enable(config);
              active.current = true;
            }
          });
        }
      }).catch(() => { /* Optional analytics may be blocked. */ });
    const sync = (event: StorageEvent) => {
      if (event.key === preferenceKey && active.current && !permitted()) location.reload();
    };
    window.addEventListener("storage", sync);
    return () => { controller.abort(); window.removeEventListener("storage", sync); };
  }, []);

  useEffect(() => {
    if (active.current) void import("@/lib/vendors").then(tags => tags.view()).catch(() => {});
  }, [path]);

  if (!config) return null;

  function decide(next: Permission) {
    choose(next);
    setVisible(false);
    if (next === "declined") {
      if (active.current) void import("@/lib/vendors").then(tags => {
        tags.revoke();
        active.current = false;
        if (config?.mode === "enabled") location.reload();
      }).catch(() => location.reload());
    } else if (config) {
      void import("@/lib/vendors").then(tags => {
        if (!permitted()) return;
        tags.enable(config);
        active.current = true;
      }).catch(() => {});
    }
  }

  return (
    <>
      <button type="button" className="privacy-choices" aria-expanded={visible}
        onClick={() => { setEnhanced(preference() === "enhanced"); setVisible(true); }}>Cookie settings</button>
      {visible && (
        <aside className="cookie-notice" aria-label="Optional cookies" data-clarity-mask="true">
          <strong>Optional cookies</strong>
          <p>{config.ga && !config.ads && !config.gtm && !config.clarity && !config.pixel
            ? "Allow Google Analytics to measure visits and service requests?"
            : "Allow analytics, advertising measurement and session recordings to help improve this site."}
            {" "}You can call or request service either way.</p>
          {config.enhanced && (
            <label>
              <input type="checkbox" checked={enhanced} onChange={event => setEnhanced(event.target.checked)} />
              Also share a hashed email or phone number with Google for ad matching.
            </label>
          )}
          <div>
            <button type="button" className="button" onClick={() => decide("declined")}>Decline</button>
            <button type="button" className="button" onClick={() => decide(enhanced ? "enhanced" : "allowed")}>Allow</button>
          </div>
        </aside>
      )}
    </>
  );
}
