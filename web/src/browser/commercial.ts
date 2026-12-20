// The source list remains keyboard-scrollable and complete without scripts.
// Rotate the visual positions of its existing items, keeping one accessible
// image per location and the original reading order.
export function commercialCarousel(list: HTMLUListElement) {
  const controls = list.parentElement?.querySelector<HTMLElement>(".tg-commercial__controls");
  const items = Array.from(list.querySelectorAll<HTMLElement>(":scope > li"));
  if (!controls || controls.childElementCount || items.length < 2) return;
  list.dataset.enhanced = "";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !reduced.matches;
  let visible = false;
  let hovering = false;
  let offset = 0;
  let timer: number | undefined;
  let movement: Animation[] = [];
  let pending = 0;

  function button(name: string, action: string, handle: () => void) {
    const element = document.createElement("button");
    element.type = "button";
    element.setAttribute("aria-controls", list.id);
    element.setAttribute("aria-label", name);
    element.dataset.action = action;
    element.addEventListener("click", handle);
    controls!.append(element);
    return element;
  }

  function rotate(step: number) {
    offset = (offset + step + items.length) % items.length;
    items.forEach((item, i) => { item.style.order = String((i - offset + items.length) % items.length); });
  }

  function settle() {
    if (pending) rotate(pending);
    pending = 0;
    for (const effect of movement) {
      effect.onfinish = null;
      effect.cancel();
    }
    movement = [];
  }

  function fromScroll() {
    if (!list.scrollLeft) return;
    const width = items[0]!.getBoundingClientRect().width;
    if (width) rotate(Math.round(list.scrollLeft / width));
    list.scrollLeft = 0;
  }

  function schedule() {
    window.clearTimeout(timer);
    if (!playing || !visible || hovering || document.hidden) {
      settle();
      return;
    }
    timer = window.setTimeout(() => move(1), 3000);
  }

  function move(step: 1 | -1) {
    settle();
    fromScroll();
    if (reduced.matches || !items[0]!.animate) {
      rotate(step);
      schedule();
      return;
    }
    if (step < 0) rotate(-1);
    else pending = 1;
    const frames = [{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }];
    if (step < 0) frames.reverse();
    movement = items.map(card => card.animate(frames, {
      duration: playing ? 900 : 420, easing: "ease-in-out", fill: "both",
    }));
    movement[0]!.onfinish = () => { settle(); schedule(); };
  }

  function playback(enabled: boolean) {
    playing = enabled;
    toggle.dataset.action = playing ? "pause" : "play";
    toggle.setAttribute("aria-label", playing ? "Pause logo rotation" : "Start logo rotation");
    if (playing) fromScroll();
    schedule();
  }

  const toggle = button("Pause logo rotation", "pause", () => playback(!playing));
  button("Previous logos", "previous", () => { playback(false); move(-1); });
  button("Next logos", "next", () => { playback(false); move(1); });
  playback(playing);
  list.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") { hovering = true; schedule(); }
  });
  list.addEventListener("pointerleave", () => { hovering = false; schedule(); });
  list.addEventListener("pointerdown", () => playback(false));
  list.addEventListener("focus", () => playback(false));
  list.addEventListener("scroll", () => { if (list.scrollLeft && playing) playback(false); }, { passive: true });
  controls.addEventListener("focusin", event => {
    if (event.target instanceof HTMLElement && event.target.matches(":focus-visible")) playback(false);
  });
  reduced.addEventListener("change", () => playback(false));
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible) for (const image of list.querySelectorAll('img[loading="lazy"]')) {
      image.setAttribute("loading", "eager");
    }
    schedule();
  }).observe(list);
}
