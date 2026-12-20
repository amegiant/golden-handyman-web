import type { CheerioAPI } from "cheerio";
import type { PageContent } from "./inventory/parse.ts";
import { hasTimeRate } from "../src/lib/price-policy.ts";

export const lightingPath = "/services/outdoor-repairs-installations/christmas-light-installation/";
export const aboutBefore = "Whether you prefer project-based, hourly, or contract-based payment, we’ve got you covered.";
export const aboutAfter = "Whether you prefer project-based or contract-based payment, we’ve got you covered.";
export const oldHeading = "Are the linear-foot and hourly amounts added together?";
export const newHeading = "What are the rates per linear foot?";
const scope = "The accessible areas, lights and final scope are reviewed before scheduling; an exact estimate can be provided on-site.";
export const oldAnswer = "No. They are alternative ways to estimate the work. Choose the method that describes your project and include the inputs with your request. " + scope;
export const newAnswer = "One-story house: $3.50 per linear foot. Two-story house: $4.50 per linear foot. " + scope;

type Node = Record<string, unknown>;
function entities(docs: unknown[]) {
  return docs.flatMap(raw => {
    const doc = raw as Node | null;
    const graph = Array.isArray(doc?.["@graph"]) ? doc["@graph"] : [doc];
    return graph.flatMap(node => node?.["@type"] === "FAQPage" && Array.isArray(node.mainEntity)
      ? node.mainEntity as Node[] : []);
  });
}

function pair(node: Node, question: string, answer: string) {
  return node?.["@type"] === "Question" && node.name === question &&
    (node.acceptedAnswer as Node | undefined)?.text === answer;
}

export function revisedGraph(docs: unknown[]) {
  const copy = structuredClone(docs);
  const found = entities(copy).filter(node => pair(node, oldHeading, oldAnswer));
  if (found.length !== 1) throw new Error("Review the source lighting FAQ before import");
  found[0]!.name = newHeading;
  (found[0]!.acceptedAnswer as Node).text = newAnswer;
  return copy;
}

// Apply the two reviewed edits during import, before removing the old form controls.
// A future source revision must be reviewed before a different pair can be changed.
export function applyPricingRule($: CheerioAPI, path: string, graph: unknown[]) {
  if (path === "/about/") {
    $("p").filter((_, el) => $(el).text().trim() === aboutBefore).text(aboutAfter);
  }
  if (path === lightingPath && hasTimeRate(graph)) {
    const planner = $("#gh-lights-planner");
    const question = $("h3").filter((_, el) => $(el).text().trim() === oldHeading);
    if (question.length !== 1 || question.next("p").text().trim() !== oldAnswer ||
        planner.find(".gh-lights-grid").length !== 1 || planner.find(".gh-lights-rates p").length !== 2 ||
        !planner.find(".gh-lights-rates p").last().text().includes("$70 per hour per handyman.")) {
      throw new Error("Review the original lighting estimator");
    }
    question.text(newHeading).next("p").text(newAnswer);
    planner.find(".gh-lights-intro p").text("Estimate by linear feet.");
    planner.find(".gh-lights-rates p").last().remove();
    planner.find(".gh-lights-grid").replaceWith('<div class="slot-light-estimate"></div>');
    $("p").contents().each((_, child) => {
      if (child.type !== "text") return;
      child.data = child.data.replace("by linear feet or by the hour,", "by linear feet,")
        .replace("include the chosen method and quantities", "include the house height and length");
    });
    return revisedGraph(graph);
  }
  return graph;
}

// The exception is narrow: one exact legacy H3 and FAQ pair on one path.
// An unchanged rate, an unrelated removal, an edited price or a different answer still fails.
export function priceComparison(path: string, source: PageContent, target: PageContent) {
  const original = { headings: source.headings, graph: source.jsonLd, allowed: [] as string[], issue: false };
  if (hasTimeRate(target)) return { ...original, issue: true };
  if (!hasTimeRate(source)) return original;
  if (path === "/about/" && source.mainText.includes(aboutBefore) && target.mainText.includes(aboutAfter)) {
    return { ...original, allowed: ["Payment options"] };
  }
  if (path !== lightingPath || !source.mainText.includes("$70 per hour per handyman.") ||
      !source.headings.some(h => h.level === 3 && h.text === oldHeading) ||
      !source.mainText.includes(oldHeading) || !target.mainText.includes(newHeading) ||
      !target.mainText.includes(newAnswer) || !target.mainText.includes("Length estimate") ||
      entities(source.jsonLd).filter(n => pair(n, oldHeading, oldAnswer)).length !== 1 ||
      entities(target.jsonLd).filter(n => pair(n, newHeading, newAnswer)).length !== 1) {
    return { ...original, issue: true };
  }
  const headings = source.headings.map(h => h.level === 3 && h.text === oldHeading ? { ...h, text: newHeading } : h);
  return { headings, graph: revisedGraph(source.jsonLd),
    allowed: ["Introduction", "Calculation method", "Rate", "Estimator fields", "H3 and FAQ", "FAQPage"], issue: false };
}
