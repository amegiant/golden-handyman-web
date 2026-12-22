import { test, expect } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("shows all nine individual ratings above the quotes without external images", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator(".home-quotes figure");
  await page.locator(".home-quotes summary").click();
  await expect(cards).toHaveCount(9);
  const example = cards.filter({ hasText: "stop my leaky toilet" });
  const score = example.getByRole("img", { name: "5 out of 5 stars" });
  await expect(score).toHaveText("5/5");
  await expect(score.locator("path")).toHaveCount(5);
  expect(await cards.evaluateAll(nodes => nodes.every(node => {
    const stars = node.querySelector("svg")!;
    const text = node.querySelector("blockquote")!.getBoundingClientRect();
    const box = stars.getBoundingClientRect();
    return box.width >= 110 && box.height >= 19 && box.bottom < text.top &&
      getComputedStyle(stars).color === "rgb(244, 172, 0)" &&
      node.querySelector(".review-rating")?.textContent === "5/5";
  }))).toBe(true);
});
