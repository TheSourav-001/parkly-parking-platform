/**
 * Central Bangladesh Vehicle Categories Registry
 * Matches backend vehicle_types slugs for backward compatibility.
 */
export const BANGLADESH_VEHICLE_CATEGORIES = [
  { slug: 'bike', name: 'Motorcycle / Scooter' },
  { slug: 'bicycle', name: 'Bicycle' },
  { slug: 'hatchback', name: 'Hatchback' },
  { slug: 'car', name: 'Sedan' },
  { slug: 'suv', name: 'SUV / Crossover' },
  { slug: 'mpv', name: 'MPV / Family Car' },
  { slug: 'microbus', name: 'Microbus' },
  { slug: 'pickup', name: 'Pickup' },
  { slug: 'covered_van', name: 'Covered Van' },
  { slug: 'ev', name: 'EV / Hybrid' },
]

export function getVehicleCategoryLabel(slug) {
  const found = BANGLADESH_VEHICLE_CATEGORIES.find((v) => v.slug === slug)
  return found ? found.name : slug
}

