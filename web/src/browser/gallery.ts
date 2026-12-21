// Source images remain ordinary local links if a browser has no modal
// support or scripting is unavailable. Only enhance reviewed photo anchors.
export function enableGallery(group: HTMLElement) {
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const entries = [...group.querySelectorAll<HTMLAnchorElement>("a[href]")].flatMap(link => {
    const img = link.querySelector("img");
    const target = new URL(link.href);
    return img && target.origin === location.origin && /^\/(?:media|wp-content\/uploads)\/.+\.(?:webp|jpe?g|png)$/i.test(target.pathname)
      ? [{ link, alt: img.alt, src: target.pathname }] : [];
  });
  if (!entries.length) return;

  const dialog = document.createElement("dialog");
  dialog.className = "project-viewer";
  dialog.setAttribute("aria-label", "Project photos");
  const image = new Image();
  const tools = document.createElement("div");
  const counter = document.createElement("span");
  counter.setAttribute("aria-live", "polite");
  const button = (label: string, symbol: string, action: () => void) => {
    const control = document.createElement("button");
    control.type = "button";
    control.setAttribute("aria-label", label);
    control.textContent = symbol;
    control.addEventListener("click", action);
    return control;
  };
  let current = 0;
  function display(index: number) {
    current = (index + entries.length) % entries.length;
    const entry = entries[current]!;
    image.alt = entry.alt;
    image.src = entry.src;
    counter.textContent = `${current + 1} / ${entries.length}`;
  }
  function previous() { display(current - 1); }
  function next() { display(current + 1); }
  const close = button("Close photo", "×", () => dialog.close());
  close.autofocus = true;
  tools.append(counter);
  if (entries.length > 1) tools.append(button("Previous photo", "‹", previous), button("Next photo", "›", next));
  tools.append(close);
  dialog.append(image, tools);
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      if (event.key === "ArrowLeft") previous();
      else next();
    }
  });
  let start: { x: number; y: number } | undefined;
  image.addEventListener("touchstart", e => {
    const point = e.touches[0];
    start = e.touches.length === 1 && point ? { x: point.clientX, y: point.clientY } : undefined;
  }, { passive: true });
  image.addEventListener("touchcancel", () => { start = undefined; });
  image.addEventListener("touchend", e => {
    const point = e.changedTouches[0];
    if (start && point) {
      const delta = point.clientX - start.x;
      if (Math.abs(delta) > 50 && Math.abs(delta) > Math.abs(point.clientY - start.y) * 1.5) {
        if (delta < 0) next();
        else previous();
      }
    }
    start = undefined;
  }, { passive: true });
  entries.forEach(({ link }, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", e => {
      if (e.button || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (!dialog.isConnected) document.body.append(dialog);
      display(index);
      dialog.showModal();
    });
  });
}
