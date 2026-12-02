<script setup>
/**
 * AreaCoveredMap Component
 * Real interactive Dhaka City Map (Leaflet + Google/OSM Dhaka tiles, theme-aware)
 * displaying Parkly logo pins at the exact GPS coordinates of all 11 covered Dhaka zones.
 */
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import SectionHeader from '../common/SectionHeader.vue'
import { useSearchFiltersStore } from '../../stores/searchFilters'
import { dhakaThanaOptions, dhakaFacilities } from '../../data/dhakaFacilities'

const searchFilters = useSearchFiltersStore()
const totalHubs = dhakaFacilities.length
const totalZones = dhakaThanaOptions.length

const mapElRef = ref(null)
let mapInstance = null
let tileLayer = null
const mapMode = ref('street') // 'street' | 'satellite'

// Real GPS coordinates for all 11 covered Dhaka zones (counts synced dynamically from dhakaFacilities)
const dhakaZoneCoords = [
  { slug: 'uttara', name: 'Uttara & Airport', lat: 23.8720, lng: 90.3980 },
  { slug: 'mirpur', name: 'Mirpur', lat: 23.8069, lng: 90.3687 },
  { slug: 'badda', name: 'Badda & Kuril', lat: 23.8139, lng: 90.4256 },
  { slug: 'gulshan', name: 'Gulshan', lat: 23.7865, lng: 90.4160 },
  { slug: 'banani', name: 'Banani & Mohakhali', lat: 23.7937, lng: 90.4066 },
  { slug: 'mohammadpur', name: 'Mohammadpur', lat: 23.7658, lng: 90.3584 },
  { slug: 'tejgaon', name: 'Tejgaon & Farmgate', lat: 23.7535, lng: 90.3915 },
  { slug: 'khilgaon', name: 'Khilgaon & Malibagh', lat: 23.7516, lng: 90.4223 },
  { slug: 'dhanmondi', name: 'Dhanmondi', lat: 23.7466, lng: 90.3738 },
  { slug: 'shahbagh', name: 'Shahbagh & Ramna', lat: 23.7378, lng: 90.3953 },
  { slug: 'motijheel', name: 'Motijheel & Old Dhaka', lat: 23.7294, lng: 90.4175 },
].map((z) => ({
  ...z,
  count: dhakaFacilities.filter((f) => f.thana === z.slug).length,
}))

function selectZone(slug) {
  searchFilters.setThana(slug)
  const el = document.getElementById('discovery')
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' })
  }
}

function getTileUrl(mode) {
  if (mode === 'satellite') {
    return 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
  }
  // Real Google Roadmap of Dhaka
  return 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'
}

function setMode(mode) {
  mapMode.value = mode
  if (!mapInstance || !tileLayer) return
  tileLayer.setUrl(getTileUrl(mode))
}

function initDhakaMap() {
  if (!mapElRef.value || mapInstance) return

  mapInstance = L.map(mapElRef.value, {
    center: [23.7950, 90.3950],
    zoom: 12,
    scrollWheelZoom: false,
    attributionControl: false,
  })

  tileLayer = L.tileLayer(getTileUrl(mapMode.value), {
    maxZoom: 19,
    subdomains: ['0', '1', '2', '3'],
  }).addTo(mapInstance)

  // Place Parkly Logo Pins on every covered Dhaka zone
  dhakaZoneCoords.forEach((zone) => {
    const icon = L.divIcon({
      className: 'parkly-coverage-div-icon',
      html: `
        <div class="cov-pin-wrap" title="${zone.name} (${zone.count} hubs)">
          <span class="cov-logo-ring">
            <img src="/logo.png" alt="Parkly" class="cov-logo-img" />
          </span>
          <span class="cov-label-pill">
            <strong>${zone.name}</strong>
            <span class="cov-count">${zone.count}</span>
          </span>
        </div>
      `,
      iconSize: [140, 32],
      iconAnchor: [16, 16],
    })

    const marker = L.marker([zone.lat, zone.lng], { icon }).addTo(mapInstance)
    marker.on('click', () => selectZone(zone.slug))
  })
}

onMounted(() => {
  nextTick(() => {
    initDhakaMap()
  })
})

onUnmounted(() => {
  if (mapInstance) {
    try {
      mapInstance.remove()
    } catch {
      // Ignore cleanup error
    }
    mapInstance = null
  }
})
</script>

<template>
  <section id="area-covered" class="area-covered-section">
    <div class="area-container">
      <SectionHeader
        eyebrow="Area Covered"
        title="Real Dhaka City Parking Coverage Map"
        :subtitle="`Parkly covers ${totalZones} major Dhaka zones with ${totalHubs} parking hubs. Click any Parkly logo pin on the Dhaka map to search that area.`"
      />

      <div class="dhaka-real-map-frame">
        <!-- Map Mode Toggle (Street Map / Satellite) -->
        <div class="cov-map-toolbar" role="tablist" aria-label="Coverage Map Mode">
          <button
            type="button"
            class="cov-mode-btn"
            :class="{ 'is-active': mapMode === 'street' }"
            @click="setMode('street')"
          >
            Dhaka Map
          </button>
          <button
            type="button"
            class="cov-mode-btn"
            :class="{ 'is-active': mapMode === 'satellite' }"
            @click="setMode('satellite')"
          >
            Satellite
          </button>
        </div>

        <!-- Real Leaflet Dhaka Map -->
        <div ref="mapElRef" class="dhaka-leaflet-canvas" aria-label="Real Dhaka City Coverage Map"></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.area-covered-section {
  padding: 100px 24px;
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border);
  scroll-margin-top: var(--nav-h, 72px);
}

.area-container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 36px;
}

.dhaka-real-map-frame {
  position: relative;
  width: 100%;
  height: 520px;
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  box-shadow: var(--shadow-sm);
}

.dhaka-leaflet-canvas {
  width: 100%;
  height: 100%;
  z-index: 1;
}

.cov-map-toolbar {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 1000;
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
}

.cov-mode-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.cov-mode-btn.is-active {
  background-color: var(--color-primary, #0F766E);
  color: #FFFFFF;
}

:deep(.parkly-coverage-div-icon) {
  background: transparent;
  border: none;
}

:deep(.cov-pin-wrap) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: transform 0.15s ease;
}

:deep(.cov-pin-wrap:hover) {
  transform: scale(1.06);
}

:deep(.cov-logo-ring) {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: #FFFFFF;
  border: 2px solid #0F766E;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.2);
  flex-shrink: 0;
}

:deep(.cov-logo-img) {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

:deep(.cov-label-pill) {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.94);
  border: 1px solid #E2E8F0;
  font-size: 0.7rem;
  color: #0F172A;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
}

:deep(.cov-count) {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 999px;
  background-color: #0F766E;
  color: #FFFFFF;
}

@media (max-width: 768px) {
  .dhaka-real-map-frame {
    height: 420px;
  }
}
</style>
