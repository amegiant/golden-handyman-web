// Without scripting the same grid, captions and photos remain readable.
// Add zoom controls only when the browser can open a real dialog.
export function enableGallery(group: HTMLElement) {
  const photos = group.tagName === "FIGURE" ? [group] :
    [...group.querySelectorAll<HTMLElement>(".work-grid figure[data-service], .gh-project-grid > article")];
  const filters = [...group.querySelectorAll<HTMLButtonElement>("button[data-category]")];
  const status = group.querySelector<HTMLElement>('[role="status"]');
  function filter(category: string) {
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.category === category)));
    photos.forEach(photo => { photo.hidden = !!category && photo.dataset.service !== category; });
    const count = photos.filter(photo => !photo.hidden).length;
    if (status) status.textContent = (category || "All") + " · " + count + (count === 1 ? " photo" : " photos");
  }
  filters.forEach(button => button.addEventListener("click", () => filter(button.dataset.category ?? "")));
  // An existing link to a particular example must also work after filtering.
  if (filters.length) window.addEventListener("hashchange", () => {
    const photo = photos.find(item => item.id && "#" + item.id === location.hash);
    if (!photo?.hidden) return;
    filter("");
    photo.scrollIntoView();
  });
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const all = photos.flatMap(photo => {
    const frame = photo.querySelector<HTMLElement>("[data-full]");
    const img = frame?.querySelector("img");
    if (!frame || !img || !frame.dataset.full) return [];
    const target = new URL(frame.dataset.full, location.origin);
    if (target.origin !== location.origin || !(target.pathname === "/api/work-photo" ||
        /^\/media\/[\w.-]+\.webp$/i.test(target.pathname))) return [];
    const link = document.createElement("button");
    link.type = "button";
    link.setAttribute("aria-label", "View " + img.alt);
    link.setAttribute("aria-haspopup", "dialog");
    frame.append(link);
    return [{ link, photo, alt: img.alt, src: target.pathname + target.search }];
  });
  if (!all.length) return;
  let entries = all;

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
  const back = button("Previous photo", "‹", previous);
  const forward = button("Next photo", "›", next);
  tools.append(back, forward);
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
  all.forEach(entry => {
    entry.link.addEventListener("click", () => {
      entries = all.filter(item => !item.photo.hidden);
      const index = entries.indexOf(entry);
      if (index < 0) return;
      back.hidden = forward.hidden = entries.length < 2;
      if (!dialog.isConnected) document.body.append(dialog);
      display(index);
      dialog.showModal();
    });
  });
}
