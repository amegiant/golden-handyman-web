import { preference } from "@/lib/measurement";

// Yelp's script belongs to Yelp and may set cookies. It loads only when the visitor
// comes close to the reviews, and never after a "Decline". The links stay in both cases.
export function enableYelpCards(cards: NodeListOf<HTMLElement>) {
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const { globalPrivacyControl } = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (globalPrivacyControl || preference() === "declined") return;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.yelp.com/embed/widgets.js";
    document.head.append(script);
  }, { rootMargin: "600px 0px" });
  for (const card of cards) observer.observe(card);
}
