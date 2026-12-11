<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({ latitude: '', longitude: '' }),
  },
})

const emit = defineEmits(['update:modelValue'])

let map
let marker
const mapElement = ref(null)

function parseCoordinates(value) {
  const rawLatitude = value?.latitude
  const rawLongitude = value?.longitude
  if (rawLatitude === '' || rawLatitude === undefined || rawLatitude === null
    || rawLongitude === '' || rawLongitude === undefined || rawLongitude === null) {
    return null
  }

  const latitude = Number(rawLatitude)
  const longitude = Number(rawLongitude)

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
    || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return null
  }

  return [latitude, longitude]
}

function updateMarker() {
  if (!map) return

  const coordinates = parseCoordinates(props.modelValue)
  if (!coordinates) {
    marker?.remove()
    marker = null
    return
  }

  if (marker) {
    marker.setLatLng(coordinates)
  } else {
    marker = L.circleMarker(coordinates, {
      radius: 8,
      color: '#ffffff',
      weight: 3,
      fillColor: '#0f766e',
      fillOpacity: 1,
    }).addTo(map)
  }

  map.setView(coordinates, Math.max(map.getZoom(), 15))
}

watch(
  () => [props.modelValue?.latitude, props.modelValue?.longitude],
  updateMarker,
)

onMounted(async () => {
  await nextTick()
  if (!mapElement.value) return

  const initialCoordinates = parseCoordinates(props.modelValue)
  map = L.map(mapElement.value, {
    center: initialCoordinates || [23.8103, 90.4125],
    zoom: initialCoordinates ? 15 : 12,
    scrollWheelZoom: false,
  })

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map)

  map.on('click', event => {
    emit('update:modelValue', {
      latitude: event.latlng.lat.toFixed(7),
      longitude: event.latlng.lng.toFixed(7),
    })
  })

  updateMarker()
  map.invalidateSize()
})

onBeforeUnmount(() => {
  map?.remove()
  map = null
  marker = null
})
</script>

<template>
  <div ref="mapElement" class="facility-location-map" role="application" aria-label="Select facility coordinates on the map" />
</template>

<style scoped>
.facility-location-map {
  width: 100%;
  height: 280px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-surface-subtle);
}

@media (max-width: 560px) {
  .facility-location-map {
    height: 230px;
  }
}
</style>
