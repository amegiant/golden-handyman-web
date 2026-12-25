// These groups and names follow the public Service Areas directory.
// Neighbor labels are editorial, not generated links or customer locations.
export const regions = {
  "Denver": ["Denver", "Glendale"],
  "West metro": ["Arvada", "Edgewater", "Golden", "Lakeside", "Lakewood", "Morrison", "Mountain View", "Wheat Ridge"],
  "North metro": ["Brighton", "Broomfield", "Commerce City", "Dacono", "Federal Heights", "Lochbuie", "Northglenn", "Thornton", "Westminster"],
  "Boulder area": ["Boulder", "Erie", "Lafayette", "Louisville", "Superior"],
  "South metro": ["Bow Mar", "Castle Pines", "Castle Rock", "Columbine Valley", "Englewood", "Littleton", "Lone Tree", "Sheridan", "Highlands Ranch"],
  "East & southeast": ["Aurora", "Centennial", "Cherry Hills Village", "Elizabeth", "Foxfield", "Greenwood Village", "Parker"],
} as const;
export type Region = keyof typeof regions;
export type City = typeof regions[Region][number];
export const cities: readonly string[] = Object.values(regions).flat();
export const isCity = (value: unknown): value is City => typeof value === "string" && cities.includes(value);
export function regionOf(city: City) {
  return (Object.keys(regions) as Region[]).find(name => (regions[name] as readonly string[]).includes(city))!;
}

export const nearby: Record<City, [City, City, City?]> = {
  Denver: ["Glendale", "Lakewood", "Englewood"],
  Glendale: ["Denver", "Aurora", "Cherry Hills Village"],
  Arvada: ["Westminster", "Wheat Ridge", "Golden"],
  Edgewater: ["Lakewood", "Wheat Ridge", "Denver"],
  Golden: ["Lakewood", "Wheat Ridge", "Arvada"],
  Lakeside: ["Mountain View", "Wheat Ridge", "Denver"],
  Lakewood: ["Edgewater", "Golden", "Morrison"],
  Morrison: ["Lakewood", "Golden"],
  "Mountain View": ["Lakeside", "Wheat Ridge", "Denver"],
  "Wheat Ridge": ["Arvada", "Edgewater", "Lakewood"],
  Brighton: ["Commerce City", "Thornton"],
  Broomfield: ["Westminster", "Superior", "Northglenn"],
  "Commerce City": ["Brighton", "Thornton", "Denver"],
  "Federal Heights": ["Westminster", "Northglenn", "Thornton"],
  Northglenn: ["Thornton", "Federal Heights", "Westminster"],
  Thornton: ["Northglenn", "Federal Heights", "Commerce City"],
  Westminster: ["Arvada", "Broomfield", "Federal Heights"],
  Boulder: ["Superior", "Broomfield"],
  Superior: ["Boulder", "Broomfield"],
  Erie: ["Lafayette", "Dacono", "Broomfield"],
  Lafayette: ["Louisville", "Erie", "Broomfield"],
  Louisville: ["Superior", "Lafayette", "Broomfield"],
  Lochbuie: ["Brighton", "Thornton"],
  Dacono: ["Erie", "Thornton", "Broomfield"],
  "Bow Mar": ["Littleton", "Columbine Valley", "Sheridan"],
  "Castle Pines": ["Castle Rock", "Lone Tree", "Highlands Ranch"],
  "Castle Rock": ["Castle Pines", "Parker"],
  "Columbine Valley": ["Bow Mar", "Littleton"],
  Englewood: ["Sheridan", "Littleton", "Cherry Hills Village"],
  Littleton: ["Columbine Valley", "Bow Mar", "Englewood"],
  "Lone Tree": ["Highlands Ranch", "Centennial", "Castle Pines"],
  Sheridan: ["Englewood", "Littleton", "Bow Mar"],
  "Highlands Ranch": ["Littleton", "Lone Tree", "Centennial"],
  Aurora: ["Denver", "Centennial", "Foxfield"],
  Centennial: ["Greenwood Village", "Lone Tree", "Aurora"],
  "Cherry Hills Village": ["Englewood", "Greenwood Village", "Denver"],
  Elizabeth: ["Parker", "Castle Rock"],
  Foxfield: ["Centennial", "Aurora", "Parker"],
  "Greenwood Village": ["Centennial", "Cherry Hills Village", "Englewood"],
  Parker: ["Foxfield", "Lone Tree", "Centennial"],
};
