import type { Page } from "@playwright/test";

// Document navigation unloads the application before the thank-you page.
// Save the last synthetic dataLayer in the test tab only.
export function observeNavigation() {
  window.addEventListener("pagehide", () => {
    const snapshot = window.dataLayer ?? [];
    sessionStorage.setItem("fixture-layer", JSON.stringify(snapshot));
  });
}

export async function layer(page: Page): Promise<string> {
  return page.evaluate(() => {
    const previous = location.pathname === "/thank-you/" && localStorage.getItem("gh-measurement-v1") !== "declined"
      ? JSON.parse(sessionStorage.getItem("fixture-layer") ?? "[]") : [];
    return JSON.stringify([...previous, ...window.dataLayer ?? []]);
  });
}

export async function events(page: Page): Promise<string[]> {
  const values: { event?: string }[] = JSON.parse(await layer(page));
  return values.flatMap(item => item.event ? [item.event] : []);
}
