"use client";

import { type ReactNode, useEffect, useRef } from "react";

// The HTML disclosures and GET form work on their own. Enhance only focus,
// dismissal and mouse hover so the site menu stays usable without scripts.
export function HeaderControls({ children }: { children: ReactNode }) {
  const header = useRef<HTMLElement>(null);

  useEffect(() => attachHeader(header.current!), []);

  return <header ref={header} className="site-header">{children}</header>;
}

export function attachHeader(root: HTMLElement) {
  const panel = (name: string) => root.querySelector<HTMLDetailsElement>(`[data-panel="${name}"]`)!;
  const search = panel("search");
  const services = panel("services");
  const menu = panel("menu");
  const desktop = matchMedia("(min-width: 1025px) and (hover: hover)");
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new AbortController();
  const { signal } = listeners;
  function closeAll() {
    clearTimeout(timer);
    for (const disclosure of root.querySelectorAll<HTMLDetailsElement>("details[open]")) disclosure.open = false;
  }

  search.addEventListener("toggle", () => {
    if (search.open) {
      clearTimeout(timer);
      services.open = menu.open = false;
      search.querySelector("input")?.focus({ preventScroll: true });
    }
  }, { signal });
  menu.addEventListener("toggle", () => {
    if (menu.open) search.open = false;
    else services.open = false;
  }, { signal });
  services.addEventListener("toggle", () => {
    if (services.open) search.open = false;
  }, { signal });
  services.addEventListener("mouseenter", () => {
    if (desktop.matches) timer = setTimeout(() => { services.open = true; }, 180);
  }, { signal });
  services.addEventListener("mouseleave", () => {
    clearTimeout(timer);
    if (desktop.matches && !services.contains(document.activeElement)) services.open = false;
  }, { signal });
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    if (!root.contains(event.target) || event.target.closest("a")) closeAll();
    else if (!services.contains(event.target)) services.open = false;
  }, { signal });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const current = [search, services, menu].find(p => p.open);
    if (!current) return;
    event.preventDefault();
    clearTimeout(timer);
    // Focus the summary before invalidating the open panel's layout.
    current.querySelector("summary")?.focus({ preventScroll: true });
    current.open = false;
  }, { signal });
  root.addEventListener("focusout", event => {
    if (event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) closeAll();
  }, { signal });
  desktop.addEventListener("change", closeAll, { signal });
  return () => { listeners.abort(); clearTimeout(timer); };
}
