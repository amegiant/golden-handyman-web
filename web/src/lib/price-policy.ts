// This applies to public service pricing, not opening times, visit windows,
// turnaround or an estimate expressed in linear feet.
export function mentionsTimeRate(text: string) {
  const s = text.normalize("NFKC").replace(/\p{Cf}/gu, "")
    .replace(/[⁄∕]/gu, "/").replace(/[\p{Pd}_]/gu, " ").replace(/\s+/gu, " ");
  return /\bhourly\b|\bby (?:the |an? )?hours?\b|\bper ?(?:person |worker |labor |man |handyman )?(?:hours?|hrs?)\b/i.test(s) ||
    /(?:^|\s)\/\s*(?:hr|hour)s?\b|\b(?:hr|hour) (?:rates?|pricing|fees?)\b/i.test(s) ||
    /(?:\d|[$€£]|USD|dollars?|\brate)\s*(?:\/\s*(?:h|hrs?|hours?)\b|\s+(?:an?|each|every) (?:hrs?|hours?)\b)/i.test(s) ||
    /(?:[$€£]\s*\d[\d,.]*|\d[\d.,]*\s*(?:USD|dollars?))\s+(?:for )?(?:each |every )?(?:h|hrs?|hours?)\b/i.test(s) ||
    /\b(?:hour based (?:prices?|rates?|fees?|billing)|(?:pay|charge|bill|billed|charged|billing|paid|priced) (?:for|by) (?:each |every |the )?(?:hours?|hrs?)\b)/i.test(s) ||
    /почасов|(?:оплат[аыу]|тариф|цена)\s+за\s+час|(?:\d|\$)\s*(?:в|за|\/)\s*час(?!\p{L})/iu.test(s);
}

// UnitPriceSpecification can encode billing without writing a currency
// string. Inspect decoded fields, including nested price specifications.
export function hasTimeRate(value: unknown, key = ""): boolean {
  if (typeof value === "string") {
    if (/^(?:(?:billing|price|rate|reference)?unit(?:code|text|name)?|kind|basis|billingPeriod|rateType|priceType)$/i.test(key)
      && /^(?:HUR|h|hrs?|hours?|hourly|PT1H|per[-_ ]?(?:hours?|hrs?))$/i.test(value.trim())) return true;
    return mentionsTimeRate(value);
  }
  if (Array.isArray(value)) return value.some(item => hasTimeRate(item, key));
  return value !== null && typeof value === "object" && Object.entries(value).some(([name, item]) =>
    /(?:hourly(?:rate|cost|price|cents|fee)?|(?:rate|cost|price|cents|fee)perhour)$/i.test(name) || hasTimeRate(item, name));
}
