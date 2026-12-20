export const rates = { 1: 350n, 2: 450n };

export function dollars(value: bigint) {
  return "$" + (value / 100n).toLocaleString("en-US") + "." + String(value % 100n).padStart(2, "0");
}

export function estimate(story: string, input: string) {
  if (story !== "1" && story !== "2") return { error: "Choose a one-story or two-story house." };
  const length = input.trim();
  if (!length || length.length > 64 || !/^(?:\d+\.?\d*|\.\d+)$/.test(length)) {
    return { error: "Enter a positive number for linear feet." };
  }
  const units = BigInt(length.replace(".", ""));
  if (!units) return { error: "Enter a number greater than zero for linear feet." };
  const divisor = 10n ** BigInt(length.split(".")[1]?.length ?? 0);
  const rate = rates[story];
  // Round once to the nearest cent. Avoid binary floating-point rounding.
  const cents = (units * rate + divisor / 2n) / divisor;
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) return { error: "Enter smaller values to calculate an estimate." };
  if (!cents) return { error: "This amount is too small to display to the nearest cent." };
  const scope = story === "1" ? "One-story house" : "Two-story house";
  const equation = length.replace(/^\./, "0.") + " linear ft × " + dollars(rate) + "/ft";
  const total = dollars(cents);
  const summary = ["Christmas Light Installation — estimate only", scope, equation,
    "Estimated total: " + total, "We can provide an exact estimate on-site."].join("\n");
  return { scope, equation, total, summary };
}
