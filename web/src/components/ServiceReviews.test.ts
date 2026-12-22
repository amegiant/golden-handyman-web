import { expect, it } from "vitest";
import { paths } from "@/content/pages";
import { reviewsFor } from "./ServicePage";

const first = (path: string) => reviewsFor(path)[0]!.text;

it.each([
  ["/services/plumbing-fixtures/toilet-repair-replacement/", /toilet/],
  ["/services/plumbing-fixtures/faucet-replacement/", /faucet/],
  ["/services/plumbing-fixtures/garbage-disposal-installation/", /garbage disposal/],
  ["/services/drywall-repair/", /repaired the walls/],
  ["/services/service-areas/centennial/drywall-repair/", /repaired the walls/],
  ["/services/handyman-repairs/picture-hanging/", /hung the pictures/],
  ["/services/handyman-repairs/shelf-installation/", /shelf installation/],
  ["/tv-mounting-in-the-denver-area/", /TV/],
  ["/tv-mounting-in-the-denver-area/lg-tv-mounting/", /TV/],
  ["/services/assembly-home-safety/playset-assembly/", /playset/],
  ["/services/plumbing-fixtures/sink-drains-minor-clogs/", /sink/],
])("opens the reviews on %s with one about the same job", (path, job) => {
  expect(first(path)).toMatch(job);
});

it("shows general praise before a review about an unrelated job, and never drops one", () => {
  expect(first("/services/doors-window-screens/door-stop-installation/")).toMatch(/fair pricing and quality work/);
  for (const path of paths) expect(new Set(reviewsFor(path).map(review => review.text)).size, path).toBe(9);
});
