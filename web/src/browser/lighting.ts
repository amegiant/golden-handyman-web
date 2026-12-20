import { estimate } from "@/lib/light-estimate";

export function enableLighting(root: HTMLElement) {
  const length = root.querySelector<HTMLInputElement>("#gh-lights-feet")!;
  const story = root.querySelector<HTMLSelectElement>("#gh-lights-stories")!;
  const alert = root.querySelector<HTMLElement>('[role="alert"]')!;
  const equation = root.querySelector<HTMLElement>("[data-equation]")!;
  const total = root.querySelector<HTMLElement>(".gh-lights-total")!;
  const details = root.querySelector<HTMLDetailsElement>("details")!;
  const summary = root.querySelector<HTMLTextAreaElement>("textarea")!;
  const prompt = equation.textContent;
  function update(report = false) {
    const value = estimate(story.value, length.value);
    const message = report && value.error;
    alert.textContent = message || "";
    if (message) length.setAttribute("aria-invalid", "true");
    else length.removeAttribute("aria-invalid");
    if (value.error !== undefined) {
      total.textContent = "—";
      equation.textContent = prompt;
      summary.value = "";
      details.open = false;
      details.hidden = true;
      if (report) length.focus();
      return;
    }
    equation.textContent = value.scope + " · " + value.equation;
    total.textContent = value.total;
    summary.value = value.summary;
    details.hidden = false;
    // Reserve the page's scroll padding for the sticky contact actions.
    if (report) total.scrollIntoView({ block: "nearest" });
  }
  story.addEventListener("change", () => update());
  length.addEventListener("input", () => update());
  length.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); update(true); }
  });
  root.querySelector("[data-calculate]")!.addEventListener("click", () => update(true));
  root.querySelector("[data-reset]")!.addEventListener("click", () => {
    story.value = "1";
    length.value = "";
    update();
    length.focus();
  });
  root.querySelector("fieldset")!.disabled = false;
  if (length.value) update();
}
