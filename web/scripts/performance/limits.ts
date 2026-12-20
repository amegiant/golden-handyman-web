import thresholds from "./budget.json" with { type: "json" };

export const budget = thresholds;
type Key = keyof typeof thresholds;
export function violations(values: Partial<Record<Key, number>>, keys: Key[]) {
  return keys.filter(key => {
    const measurement = values[key];
    return measurement === undefined || !Number.isFinite(measurement) || measurement < 0 || measurement > budget[key];
  });
}

export function syntheticINP(events: { interactionId: number; duration: number }[]) {
  const interactions = new Map<number, number>();
  for (const { interactionId, duration } of events) {
    if (!interactionId || duration < 0 || !Number.isFinite(duration)) continue;
    interactions.set(interactionId, Math.max(interactions.get(interactionId) ?? 0, duration));
  }
  const durations = [...interactions.values()].sort((a, b) => b - a);
  if (!durations.length) throw new Error("No interaction timing available");
  return durations[Math.floor(durations.length / 50)]!;
}

export function median(values: number[]) {
  if (!values.length || values.some(value => !Number.isFinite(value))) throw new Error("Missing lab measurement");
  const ordered = values.slice().sort((a, b) => a - b);
  const index = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[index]! : (ordered[index - 1]! + ordered[index]!) / 2;
}
