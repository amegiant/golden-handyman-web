import { describe, expect, it } from "vitest";
import { visibleFaqReview } from "../scripts/parity/visible-faq.ts";
import { lightingPath, newAnswer, newHeading, oldAnswer, oldHeading } from "../scripts/pricing-change.ts";

type Pair = [string, string];
const policy = '<form><button type="submit">Send</button><p class="confirmation-note">A request does not confirm a price or appointment.</p></form>';
const row: Pair = ["How soon?", "We review the details."];
function page(pairs: Pair[], schema = pairs) {
  const mainEntity = schema.map(([name, text]) => ({
    "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
  }));
  const json = JSON.stringify({ "@type": "FAQPage", mainEntity });
  return "<main><h2>Questions</h2>" + pairs.map(([q,a]) => "<h3>" + q + "</h3><p>" + a + "</p>").join("") +
    '</main><script type="application/ld+json">' + json + "</script>";
}

describe("visible FAQ review", () => {
  it("compares source HTML independently of legacy plugin output", () => {
    const from = page([row], [["Unseen?", "Not on the page."]]);
    const report = visibleFaqReview("/", from, page([row]));
    expect(report).toMatchObject({ exact: 1, changed: [], matchesSchema: true });
    expect(JSON.stringify(report)).not.toContain(row[0]);
    expect(visibleFaqReview("/", from, from).matchesSchema).toBe(false);
  });
  it("spots removal, additions, punctuation drift and reordered questions", () => {
    const other: Pair = ["Are you local?", "Yes."];
    const from = page([row, other]);
    expect(visibleFaqReview("/", from, page([row])).changed).toEqual([2]);
    expect(visibleFaqReview("/", from, page([row, other, other])).changed).toEqual([3]);
    expect(visibleFaqReview("/", from, page([[row[0], row[1] + "!"], other])).changed).toEqual([1]);
    expect(visibleFaqReview("/", from, page([other, row])).changed).toEqual([1, 2]);
  });
  it("requires the exact notice once beside the submit button", () => {
    const start = page([[row[0], row[1] + " Submitting a request does not confirm a price or appointment."]]);
    const target = page([row]);
    expect(visibleFaqReview("/", start, target + policy)).toMatchObject({ movedNotice: [1], changed: [] });
    const extra = " Submitting the request does not confirm a price or appointment.";
    const both = page([[row[0], row[1] + " Submitting a request does not confirm a price or appointment." + extra]]);
    expect(visibleFaqReview("/", both, target + policy).changed).toEqual([1]);
    const repeated = page([[row[0], row[1] + extra + extra]]);
    expect(visibleFaqReview("/", repeated, page([[row[0], row[1] + extra]]) + policy).changed).toEqual([1]);
    for (const invalid of ["", policy + policy, policy.replace("<form>", "<form hidden>"), policy.replace("confirm", "set")]) {
      expect(visibleFaqReview("/", start, target + invalid).changed).toEqual([1]);
    }
  });
  it("restricts the approved rate amendment to the original ninth pair", () => {
    const lead: Pair[] = Array.from({ length: 8 }, () => row);
    const before = page([...lead, [oldHeading, oldAnswer]]);
    const after = page([...lead, [newHeading, newAnswer]]);
    expect(visibleFaqReview(lightingPath, before, after)).toMatchObject({ pricing: [9], changed: [] });
    expect(visibleFaqReview("/", before, after).changed).toEqual([9]);
    expect(visibleFaqReview(lightingPath, before, after.replace("3.50", "3.60")).changed).toEqual([9]);
  });
});
