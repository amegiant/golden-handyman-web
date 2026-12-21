// The CSS loop owns playback, including when scripts are disabled. Dragging
// changes its position in logo widths so resizing never breaks the spacing.
export function enableLogoSwipe(rail: HTMLElement) {
  const first = rail.firstElementChild;
  if (!first || !("PointerEvent" in window)) return;
  const count = rail.children.length;
  let shift = 0;
  let drag: { id: number; x: number; y: number; start: number; width: number } | undefined;
  rail.dataset.swipe = "ready";

  // Don't wait until each image crosses the clip during a fast swipe.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      for (const image of rail.querySelectorAll("img")) image.loading = "eager";
    }, { rootMargin: "400px 0px" });
    observer.observe(rail);
  }

  // Keyboard focus and reduced motion use the browser's own scrollable row.
  const looping = () => getComputedStyle(first).animationName === "commercial-loop";
  function seek(cells: number) {
    shift = ((cells % count) + count) % count;
    rail.style.setProperty("--logo-shift", String(shift));
  }
  function release(event?: PointerEvent) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const { id } = drag;
    drag = undefined;
    rail.dataset.swipe = "ready";
    if (rail.hasPointerCapture(id)) rail.releasePointerCapture(id);
  }
  rail.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || !looping()) return;
    const width = first.getBoundingClientRect().width;
    if (!width) return;
    rail.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: shift, width };
  });
  rail.addEventListener("dragstart", event => { if (drag) event.preventDefault(); });
  rail.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    if (rail.dataset.swipe !== "dragging") {
      if (Math.abs(dx) < 5) return;
      if (Math.abs(event.clientY - drag.y) > Math.abs(dx)) return release();
      rail.dataset.swipe = "dragging";
    }
    seek(drag.start + dx / drag.width);
  });
  rail.addEventListener("pointerup", release);
  rail.addEventListener("pointercancel", release);
  rail.addEventListener("lostpointercapture", release);
  window.addEventListener("pagehide", () => release());
  window.addEventListener("blur", () => release());
  rail.addEventListener("wheel", event => {
    if (event.ctrlKey || !event.cancelable || Math.abs(event.deltaX) <= Math.abs(event.deltaY) || !looping()) return;
    const width = first.getBoundingClientRect().width;
    if (!width) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
    seek(shift + event.deltaX * unit / width);
  }, { passive: false });
}
