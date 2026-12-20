type ObjectNode = Record<string, unknown>;
const object = (x: unknown): x is ObjectNode => typeof x === "object" && !!x && !Array.isArray(x);

function flatten(value: unknown): ObjectNode[] {
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (!object(value)) return [];
  if (Array.isArray(value["@graph"])) return flatten(value["@graph"]);
  return [value];
}

function includesType(actual: unknown, expected: unknown) {
  return [expected].flat().every(type => [actual].flat().includes(type));
}

// Preserve original properties recursively, including ordered FAQ answers,
// breadcrumb positions, nested images, provider links and dates. Extensions
// are allowed. The top-level graph itself is unordered.
function retains(old: unknown, next: unknown, key = ""): boolean {
  if (key === "@type") return includesType(next, old);
  if (Array.isArray(old)) {
    return Array.isArray(next) && old.every((item, i) => retains(item, next[i]));
  }
  if (!object(old)) return old === next;
  return object(next) && Object.entries(old).every(([k, value]) =>
    k === "@context" || (Object.hasOwn(next, k) && retains(value, next[k], k)));
}

function validContext(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(validContext);
  return object(value) && typeof value["@context"] === "string" &&
    /^https?:\/\/schema\.org\/?$/.test(value["@context"]);
}

export function compareSchema(old: unknown[], next: unknown[]) {
  const contextChanged = old.length > 0 && validContext(old) && !validContext(next);
  const source = flatten(old);
  const candidates = flatten(next);
  const missing: number[] = [];
  const changed: number[] = [];
  const profiles: number[] = [];
  const aliases = new Map<string, string>();
  for (const n of source) {
    if (n["@type"] !== "Person" || typeof n["@id"] !== "string" || !n.name) continue;
    const same = candidates.filter(x => x["@type"] === "Person" && x.name === n.name);
    const id = same[0]?.["@id"];
    if (same.length === 1 && typeof id === "string") aliases.set(n["@id"], id);
  }

  function withAlias(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(withAlias);
    if (!object(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [
      key, key === "@id" && typeof v === "string" ? aliases.get(v) ?? v : withAlias(v),
    ]));
  }

  source.forEach((original, i) => {
    const node = withAlias(original) as ObjectNode;
    const possible = candidates.filter(candidate =>
      includesType(candidate["@type"], node["@type"]) &&
      (node["@id"] === undefined || candidate["@id"] === node["@id"]));
    if (!possible.length) {
      missing.push(i + 1);
      return;
    }
    const index = possible.findIndex(entry => retains(node, entry));
    const actual = possible[Math.max(0, index)]!;
    if (node["@type"] === "Person" && !retains(original, actual)) {
      // Compare the public byline but report privacy-related differences
      // separately, without ever writing account data to either report.
      profiles.push(i + 1);
      for (const key of ["image", "url", "sameAs"]) delete node[key];
    }
    if (!retains(node, actual)) changed.push(i + 1);
    candidates.splice(candidates.indexOf(actual), 1);
  });
  const ids = flatten(next).map(n => n["@id"]).filter(id => typeof id === "string");
  const duplicateIds = ids.length - new Set(ids).size;
  return { before: source.length, after: flatten(next).length, missing, changed, profiles, duplicateIds, contextChanged };
}

function entries(docs: unknown[]) {
  return flatten(docs).filter(item => includesType(item["@type"], "FAQPage")).flatMap(node =>
    flatten(node.mainEntity).flatMap(q =>
      typeof q.name === "string" && object(q.acceptedAnswer) && typeof q.acceptedAnswer.text === "string"
        ? [{ q: q.name, a: q.acceptedAnswer.text }] : []));
}

const typography = (text: string) => text.replace(/[’‘]/gu, "'").replace(/[“”]/gu, '"')
  .replace(/[–—]/gu, "-").replace(/\s+/gu, " ").replace(/ ([.,;?!])/gu, "$1").trim();

// Diagnostic only. Never exempt a changed property from compareSchema.
// Each visible answer can match at most one historical entry.
export function explainFaq(old: unknown[], next: unknown[], text: string) {
  const remaining = entries(next);
  const source = entries(old);
  const result = { exact: 0, typography: 0, consolidated: 0, split: 0, added: 0, unmatched: [] as number[] };
  source.forEach(({ q, a }, i) => {
    const match = (question: string, answer: string) => remaining.findIndex(item =>
      typography(item.q) === typography(question) && typography(item.a) === typography(answer));
    let index = remaining.findIndex(item => item.q === q && item.a === a);
    if (index >= 0) result.exact++;
    else if ((index = match(q, a)) >= 0) result.typography++;
    else {
      const shorter = a.replace("A request starts the conversation; it does not confirm a price or an appointment, and Tim", "Tim")
        .replace(" Submitting the request does not confirm a price or appointment.", "");
      if (shorter !== a && text.includes("A request does not confirm a price or appointment.") &&
          (index = match(q, shorter)) >= 0) result.consolidated++;
      else {
        // A legacy plugin placed two complete pairs inside the next question.
        const triple = remaining.findIndex((_, j) => j + 2 < remaining.length &&
          typography(remaining.slice(j, j + 3).map(item => item.q + item.a).join("")) === typography(q + a));
        if (triple < 0) result.unmatched.push(i + 1);
        else {
          remaining.splice(triple, 3);
          result.split++;
        }
        return;
      }
    }
    remaining.splice(index, 1);
  });
  result.added = remaining.length;
  return result;
}
