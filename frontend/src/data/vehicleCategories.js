/**
 * Central Bangladesh Vehicle Categories Registry
 * Matches backend vehicle_types slugs and category_group hierarchy.
 */
export const BANGLADESH_VEHICLE_GROUPS = [
  {
    group: 'two_wheeler',
    label: 'Two-Wheeler',
    categories: [
      { slug: 'bike', name: 'Motorcycle' },
      { slug: 'scooter', name: 'Scooter' },
      { slug: 'bicycle', name: 'Bicycle' },
    ],
  },
  {
    group: 'three_wheeler',
    label: 'Three-Wheeler',
    categories: [
      { slug: 'cng', name: 'CNG / Auto-Rickshaw' },
      { slug: 'ev_three', name: 'Electric Three-Wheeler' },
    ],
  },
  {
    group: 'passenger',
    label: 'Passenger Vehicles',
    categories: [
      { slug: 'hatchback', name: 'Hatchback' },
      { slug: 'car', name: 'Sedan' },
      { slug: 'suv', name: 'SUV / Crossover' },
      { slug: 'mpv', name: 'MPV / Family Car' },
      { slug: 'jeep', name: 'Jeep' },
      { slug: 'microbus', name: 'Microbus' },
      { slug: 'ev', name: 'EV / Hybrid' },
    ],
  },
  {
    group: 'commercial',
    label: 'Commercial Vehicles',
    categories: [
      { slug: 'pickup', name: 'Pickup' },
      { slug: 'covered_van', name: 'Covered Van' },
      { slug: 'mini_truck', name: 'Mini Truck' },
      { slug: 'truck', name: 'Truck' },
      { slug: 'bus', name: 'Bus / Minibus' },
    ],
  },
]

export const BANGLADESH_VEHICLE_CATEGORIES = BANGLADESH_VEHICLE_GROUPS.flatMap((g) =>
  g.categories.map((c) => ({ ...c, group: g.group, groupLabel: g.label }))
)

export function getVehicleCategoryLabel(slug) {
  const found = BANGLADESH_VEHICLE_CATEGORIES.find((v) => v.slug === slug)
  return found ? found.name : slug
}
