<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../services/api'
import PhotoMorphCard from '../components/ui/PhotoMorphCard.vue'
import ParklyMap from '../components/parking/ParklyMap.vue'
import SpriteIcons from '../components/icons/SpriteIcons.vue'
import Icon from '../components/icons/Icon.vue'
import { resolveFacilityPhotos } from '../composables/useStreetImagery'
import { useParkingStore } from '../stores/parking'
import { useReviewsStore } from '../stores/reviews'

const facilityClientCache = new Map()
const CLIENT_CACHE_TTL_MS = 30 * 1000
const parkingStore = useParkingStore()
const reviewsStore = useReviewsStore()

const bookingNotice = ref('')

function continueToBooking() {
  if (!facility.value?.id) return
  router.push({
    path: `/booking/${facility.value.id}`,
    query: {
      facility: JSON.stringify(facility.value),
    },
  })
}
const route = useRoute()
const router = useRouter()

const facility = ref(null)
const loading = ref(true)
const error = ref('')

const resolvedStreetPhotos = ref([])

// Dynamic gallery images from facility media records + async coordinate-matched imagery
const galleryImages = computed(() => {
  const f = facility.value
  if (!f) return []
  const raw = Array.isArray(f.images) && f.images.length
    ? f.images
    : Array.isArray(f.gallery) && f.gallery.length
      ? f.gallery
      : f.image_url
        ? [{ src: f.image_url, alt: f.name || 'Facility view', label: 'Facility View' }]
        : resolvedStreetPhotos.value

  return raw
    .map((img, i) => {
      if (typeof img === 'string') {
        return { src: img, alt: f.name || `Facility photo ${i + 1}`, label: `Photo ${i + 1}` }
      }
      return {
        src: img.src || img.url || img.image_url,
        alt: img.alt || img.caption || f.name || `Facility photo ${i + 1}`,
        label: img.label || img.caption || img.source || `Photo ${i + 1}`,
      }
    })
    .filter((img) => Boolean(img.src))
})

const heroTotalAvailable = computed(() => {
  const rows = availabilities.value
  if (!rows.length) return null
  return rows.reduce((sum, item) => sum + (Number(item.available_slots) || 0), 0)
})

const heroTotalCapacity = computed(() => {
  const rows = availabilities.value
  if (!rows.length) return null
  return rows.reduce((sum, item) => sum + (Number(item.total_slots) || 0), 0)
})

const HERO_DONUT_CIRCUMFERENCE = 2 * Math.PI * 36
const heroDonutOffset = computed(() => {
  const avail = heroTotalAvailable.value
  const total = heroTotalCapacity.value
  if (avail === null || !total || total <= 0) return HERO_DONUT_CIRCUMFERENCE
  const ratio = Math.min(1, Math.max(0, avail / total))
  return HERO_DONUT_CIRCUMFERENCE * (1 - ratio)
})

const activeImageIndex = ref(0)
const activeImage = computed(() => galleryImages.value[activeImageIndex.value] || galleryImages.value[0] || null)
const lightboxOpen = ref(false)
const pricingPeriod = ref('hourly')
const locationCopied = ref(false)
const openFaqIndex = ref(0)

function openLightbox(index = 0) {
  if (!galleryImages.value.length) return
  activeImageIndex.value = index
  lightboxOpen.value = true
}

function closeLightbox() {
  lightboxOpen.value = false
}

function prevLightbox() {
  if (!galleryImages.value.length) return
  activeImageIndex.value = (activeImageIndex.value - 1 + galleryImages.value.length) % galleryImages.value.length
}

function nextLightbox() {
  if (!galleryImages.value.length) return
  activeImageIndex.value = (activeImageIndex.value + 1) % galleryImages.value.length
}

function getRateAmountForPeriod(rate) {
  if (!rate) return null
  if (pricingPeriod.value === 'daily') return rate.daily_rate ?? null
  if (pricingPeriod.value === 'monthly') return rate.monthly_rate ?? null
  return rate.rate_amount ?? rate.first_hour_rate ?? null
}

function getPeriodUnitLabel() {
  if (pricingPeriod.value === 'daily') return 'day'
  if (pricingPeriod.value === 'monthly') return 'month'
  return 'hour'
}

const hasValidCoordinates = computed(() => {
  const lat = parseFloat(facility.value?.latitude)
  const lng = parseFloat(facility.value?.longitude)
  return Number.isFinite(lat) && Number.isFinite(lng)
})

const mapFacilitiesList = computed(() => {
  return hasValidCoordinates.value && facility.value ? [facility.value] : []
})

const directionsUrl = computed(() => {
  if (!hasValidCoordinates.value) return null
  const lat = parseFloat(facility.value.latitude)
  const lng = parseFloat(facility.value.longitude)
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
})

async function copyLocation() {
  const text = hasValidCoordinates.value
    ? `${formatAddress()} (${facility.value.latitude}, ${facility.value.longitude})`
    : formatAddress()
  try {
    await navigator.clipboard.writeText(text)
    locationCopied.value = true
    setTimeout(() => {
      locationCopied.value = false
    }, 2000)
  } catch {
    // Ignore clipboard failure
  }
}

const facilityAmenities = computed(() => {
  const f = facility.value
  if (f && Array.isArray(f.amenities) && f.amenities.length) {
    return f.amenities.map((a) => (typeof a === 'string' ? { label: a, key: a.toLowerCase(), icon: 'shield' } : a))
  }
  return [
    { key: 'covered', label: 'Covered Parking', icon: 'roof' },
    { key: 'cctv', label: 'CCTV Monitoring', icon: 'cctv' },
    { key: 'security', label: 'Security Staff', icon: 'shield' },
    { key: 'lit', label: 'Well Lit Area', icon: 'bulb' },
    { key: '24_7', label: '24/7 Access', icon: 'clock' },
  ]
})

const facilityReviews = computed(() => {
  if (reviewsStore.items.length) return reviewsStore.items
  return Array.isArray(facility.value?.reviews) ? facility.value.reviews : []
})

const platformFaqs = [
  {
    q: 'How can I book a parking space here?',
    a: 'Click "Continue to Booking" on this page, select your vehicle category and arrival window, and confirm your bay reservation.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'Parkly supports SSLCOMMERZ digital payments (cards and mobile financial services like bKash/Nagad) as well as verified on-site settlement where enabled.',
  },
  {
    q: 'Can I change or cancel my booking?',
    a: 'You can view and manage active bookings from your Parkly Profile before your scheduled entry window.',
  },
  {
    q: 'Is there a height or vehicle size limit?',
    a: 'Supported vehicle categories and any height or gate restrictions are listed in the Entry & Access Information and Parking Rates sections above.',
  },
]

function toggleFaq(index) {
  openFaqIndex.value = openFaqIndex.value === index ? -1 : index
}
const vehicleRates = computed(() => {
  const snakeCaseRates = facility.value?.vehicle_rates
  const camelCaseRates = facility.value?.vehicleRates
  const rates = Array.isArray(snakeCaseRates) && snakeCaseRates.length
    ? snakeCaseRates
    : Array.isArray(camelCaseRates) && camelCaseRates.length
      ? camelCaseRates
      : snakeCaseRates ?? camelCaseRates ?? []
  return Array.isArray(rates) ? rates : [rates]
})

const availabilities = computed(() => {
  return facility.value?.availabilities || []
})

const heroAvailabilityRecords = computed(() => {
  const pluralRecords = facility.value?.availabilities
  const singularRecord = facility.value?.availability
  const records = Array.isArray(pluralRecords)
    ? pluralRecords.length ? pluralRecords : singularRecord || []
    : pluralRecords || singularRecord || []

  if (Array.isArray(records)) return records
  return records ? [records] : []
})

function vehicleTypeId(item) {
  return item?.vehicle_type_id ??
    item?.vehicleTypeId ??
    item?.vehicle_type?.id ??
    item?.vehicleType?.id ??
    null
}

function vehicleTypeSlug(item) {
  const slug =
    item?.vehicle_type?.slug ||
    item?.vehicleType?.slug ||
    item?.vehicle_type_slug ||
    item?.vehicleTypeSlug

  return slug ? String(slug).trim().toLowerCase() : null
}

function vehicleTypeLabel(item) {
  const name =
    item?.vehicle_type?.name ||
    item?.vehicleType?.name ||
    item?.vehicle_type?.type_name ||
    item?.vehicle_type?.typeName ||
    item?.vehicleType?.type_name ||
    item?.vehicleType?.typeName ||
    item?.type_name ||
    item?.typeName ||
    item?.vehicle_type_name ||
    item?.vehicleTypeName ||
    item?.vehicle_name ||
    item?.vehicleName

  return name ? String(name).trim().toLowerCase() : null
}

function hasVehicleType(item) {
  return vehicleTypeId(item) != null ||
    vehicleTypeSlug(item) != null ||
    vehicleTypeLabel(item) != null
}

function sameVehicleType(left, right) {
  const leftId = vehicleTypeId(left)
  const rightId = vehicleTypeId(right)
  if (leftId != null && rightId != null) {
    return String(leftId) === String(rightId)
  }

  const leftSlug = vehicleTypeSlug(left)
  const rightSlug = vehicleTypeSlug(right)
  if (leftSlug && rightSlug) return leftSlug === rightSlug

  const leftName = vehicleTypeLabel(left)
  const rightName = vehicleTypeLabel(right)
  return Boolean(leftName && rightName && leftName === rightName)
}

function vehicleTypeKey(item, index) {
  const id = vehicleTypeId(item)
  if (id != null) return `id-${id}`

  const slug = vehicleTypeSlug(item)
  if (slug) return `slug-${slug}`

  const name = vehicleTypeLabel(item)
  return name ? `name-${name}` : `vehicle-${index}`
}

const heroVehiclePairs = computed(() => {
  const pairs = []

  vehicleRates.value.forEach((rate, index) => {
    if (!hasVehicleType(rate) || rate.is_active === false) return

    const existing = pairs.find(pair => sameVehicleType(pair.rate, rate))
    if (!existing) {
      pairs.push({
        key: vehicleTypeKey(rate, index),
        name: vehicleName(rate),
        rate,
        availability: null,
      })
    }
  })

  heroAvailabilityRecords.value.forEach((availability, index) => {
    if (!hasVehicleType(availability)) return

    const existing = pairs.find(pair =>
      sameVehicleType(pair.rate || pair.availability, availability)
    )
    if (existing) {
      existing.availability = availability
      return
    }

    pairs.push({
      key: vehicleTypeKey(availability, index),
      name: vehicleName(availability),
      rate: null,
      availability,
    })
  })

  const matchedPairs = pairs.filter(pair => pair.rate && pair.availability)
  const unmatchedPairs = pairs.filter(pair => !pair.rate || !pair.availability)
  return [...matchedPairs, ...unmatchedPairs].slice(0, 2)
})

const heroAvailabilityRows = computed(() => {
  const typedAvailability = heroVehiclePairs.value
    .filter(pair => pair.availability)
    .map(pair => ({
      key: pair.key,
      name: pair.name,
      item: pair.availability,
    }))

  if (typedAvailability.length) return typedAvailability.slice(0, 2)

  return heroAvailabilityRecords.value
    .filter(item => !hasVehicleType(item))
    .slice(0, 2)
    .map((item, index) => ({
      key: `facility-${item.id ?? index}`,
      name: 'Facility total',
      item,
    }))
})

const heroPricingRevealed = ref(false)
const heroAvailabilityPanel = ref(null)

function vehicleName(item) {
  const directName =
    item?.vehicle_type?.name ||
    item?.vehicleType?.name ||
    item?.vehicle_type?.type_name ||
    item?.vehicle_type?.typeName ||
    item?.vehicleType?.type_name ||
    item?.vehicleType?.typeName ||
    item?.vehicle_type_name ||
    item?.vehicleTypeName ||
    item?.vehicle_name ||
    item?.vehicleName ||
    item?.name

  if (directName) return directName

  const slug = vehicleTypeSlug(item)
  return slug
    ? slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, character => character.toUpperCase())
    : 'All Supported Vehicles'
}

function availableCount(item) {
  const slots = item?.available_slots ?? item?.availableSlots
  if (slots == null) return null
  const value = Number(slots)
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null
}

function totalCount(item) {
  const slots = item?.total_slots ?? item?.totalSlots
  if (slots == null) return null
  const value = Number(slots)
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null
}

function availabilityPercent(item) {
  const total = totalCount(item)
  const available = availableCount(item)
  if (total == null || available == null || total === 0) return 0

  return Math.round((Math.min(available, total) / total) * 100)
}

function availabilityTone(item) {
  if (!item || availableCount(item) == null || totalCount(item) == null) return 'amber'
  if (totalCount(item) === 0 || availableCount(item) === 0) return 'red'

  return availableCount(item) / totalCount(item) >= 0.5 ? 'green' : 'amber'
}

function availabilityStatus(item) {
  if (!item || availableCount(item) == null || totalCount(item) == null) {
    return 'Availability unavailable'
  }
  if (totalCount(item) === 0 || availableCount(item) === 0) return 'Full'
  if (availabilityTone(item) === 'green') return 'Available'
  return 'Limited'
}

function formatHeroRate(rate) {
  const rawAmount = rate?.rate_amount ?? rate?.rateAmount
  const amount = Number(rawAmount)
  if (rawAmount == null || !Number.isFinite(amount)) {
    return null
  }

  return formatHeroAmount(amount)
}

function heroRateUnit(rate) {
  return rate?.rate_unit ?? rate?.rateUnit ?? null
}

function formatHeroMinimumCharge(rate) {
  const rawAmount = rate?.min_charge_amount ??
    rate?.minChargeAmount ??
    rate?.minimum_charge_amount
  const amount = Number(rawAmount)
  if (rawAmount == null || !Number.isFinite(amount)) {
    return null
  }

  return formatHeroAmount(amount)
}

function formatHeroAmount(amount) {
  return amount.toLocaleString('en-BD', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

function showHeroPricing() {
  heroPricingRevealed.value = true
}

function handleHeroPointerEnter(event) {
  if (event.pointerType === 'mouse') {
    showHeroPricing()
  }
}

function handleHeroPointerLeave(event) {
  if (event.pointerType === 'mouse') {
    hideHeroPricingOnLeave()
  }
}

function showHeroPricingOnFocus(event) {
  if (!event.target.closest('.hero-pricing-toggle')) {
    showHeroPricing()
  }
}

function hideHeroPricingOnLeave() {
  if (!heroAvailabilityPanel.value?.contains(document.activeElement)) {
    heroPricingRevealed.value = false
  }
}

function hideHeroPricingOnFocusOut(event) {
  if (!heroAvailabilityPanel.value?.contains(event.relatedTarget)) {
    heroPricingRevealed.value = false
  }
}

function formatRate(rate) {
  const amount = Number(rate.rate_amount ?? 0)
  const unit = rate.rate_unit || 'hour'

  return `৳${amount.toLocaleString('en-BD')} / ${unit}`
}

function formatAddress() {
  const location = facility.value?.location

  if (facility.value?.address_text) {
    return facility.value.address_text
  }

  if (!location) return 'Location information unavailable'

  return [
    location.area,
    location.thana,
    location.district,
    location.division,
  ].filter(Boolean).join(', ') || location.name || 'Location information unavailable'
}

async function loadStreetGalleryAsync(fac) {
  resolvedStreetPhotos.value = []
  if (!fac) return
  const lat = parseFloat(fac.latitude)
  const lng = parseFloat(fac.longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
  try {
    const res = await resolveFacilityPhotos(lat, lng)
    if (res?.gallery?.length) {
      resolvedStreetPhotos.value = res.gallery
    }
  } catch {
    // Non-blocking imagery load
  }
}

async function loadFacility() {
  const id = String(route.params.id || '')
  error.value = ''
  activeImageIndex.value = 0

  // 1. Progressive instant seed from store / route query / client cache
  const cached = facilityClientCache.get(id)
  if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
    facility.value = cached.data
    loading.value = false
    loadStreetGalleryAsync(cached.data)
    return
  }

  let hasInstant = false
  const storeMatch = parkingStore.facilities?.find((f) => String(f.id) === id)
  if (storeMatch) {
    facility.value = storeMatch
    hasInstant = true
  } else if (route.query.facility) {
    try {
      facility.value = JSON.parse(route.query.facility)
      hasInstant = true
    } catch {
      // Ignore query parse errors
    }
  }

  loading.value = !hasInstant

  try {
    const response = await api.get(`/api/v1/facilities/${id}`)
    const refreshedFacility = response.data?.data || response.data
    if (refreshedFacility) {
      facility.value = refreshedFacility
      facilityClientCache.set(id, { data: refreshedFacility, ts: Date.now() })
      loadStreetGalleryAsync(refreshedFacility)
      reviewsStore.fetchSummary(id)
      reviewsStore.fetchReviews(id)
    } else if (!facility.value) {
      throw new Error('The facility API returned no data')
    }
  } catch (err) {
    console.error('Failed to load parking facility:', err)
    if (facility.value) {
      loadStreetGalleryAsync(facility.value)
    } else {
      error.value = 'Unable to load parking details. Please try again.'
    }
  } finally {
    loading.value = false
  }
}

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/find-parking')
  }
}

function getAvailability(vehicleTypeId) {
  const item = availabilities.value.find(
    availability => String(
      availability.vehicle_type_id ??
      availability.vehicleType?.id
    ) === String(vehicleTypeId)
  )

  return item || null
}

onMounted(loadFacility)

watch(
  [() => route.params.id, () => route.query.facility],
  loadFacility
)
</script>


<template>
  <main class="details-page">
    <SpriteIcons />
    <div class="details-container">

      <button class="back-button" @click="goBack">
        <span>←</span> Back to search results
      </button>

      <!-- Loading -->
      <div v-if="loading" class="state-card">
        <div class="loader"></div>
        <h2>Finding your parking details</h2>
        <p>Please wait while we load the facility information.</p>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="state-card">
        <div class="error-icon">!</div>
        <h2>Parking details unavailable</h2>
        <p>{{ error }}</p>
        <button class="primary-button" @click="loadFacility">
          Try Again
        </button>
      </div>

      <template v-else-if="facility">

        <section class="facility-hero" aria-labelledby="facility-name">
          <img v-if="galleryImages.length" class="facility-cover" :src="galleryImages[0].src" alt="" />
          <div class="hero-content">
            <div class="hero-brand-row">
              <div class="hero-title-group">
                <span class="facility-category">PARKLY / FACILITY DIRECTORY</span>
                <div class="hero-name-line">
                  <h1 id="facility-name">{{ facility.name || 'Parking Facility' }}</h1>
                  <span v-if="facility.is_verified || facility.verification_status === 'verified'" class="verified-inline-badge">
                    ✓ Verified Facility
                  </span>
                </div>
              </div>
            </div>

            <p class="hero-address">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <span>{{ formatAddress() }}</span>
            </p>

            <div class="hero-tags">
              <span class="hero-tag">Facility ID: #{{ facility.id }}</span>
              <span class="hero-tag">{{ facility.status || 'Registered' }}</span>
            </div>

            <div class="hero-meta-footer">
              <div class="hero-meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                <div>
                  <small>Operating Hours</small>
                  <strong>{{ facility.operating_hours || 'Not provided' }}</strong>
                </div>
              </div>
              <div class="hero-meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
                  <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
                </svg>
                <div>
                  <small>Facility Type</small>
                  <strong>{{ facility.facility_type || 'Public Parking' }}</strong>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Panel: Live Availability + Donut Gauge + CTA -->
          <div class="hero-live-panel" role="region" aria-label="Facility live availability">
            <div class="hero-live-top">
              <strong>Live Availability</strong>
              <span class="hero-live-pill">
                <span class="live-dot"></span>
                Live
              </span>
            </div>

            <div class="hero-live-body">
              <div class="hero-donut-wrap">
                <svg width="88" height="88" viewBox="0 0 88 88" class="hero-donut-svg">
                  <circle cx="44" cy="44" r="36" class="donut-bg" />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    class="donut-progress"
                    :stroke-dasharray="HERO_DONUT_CIRCUMFERENCE"
                    :stroke-dashoffset="heroDonutOffset"
                  />
                </svg>
                <div class="hero-donut-text">
                  <strong>{{ heroTotalAvailable ?? '—' }} <small>/ {{ heroTotalCapacity ?? '—' }}</small></strong>
                  <span>Spaces</span>
                </div>
              </div>

              <div class="hero-vehicle-breakdown">
                <div
                  v-for="row in heroAvailabilityRows"
                  :key="`hero-v-${row.key}`"
                  class="hero-v-row"
                >
                  <span class="hero-v-name">{{ row.name }}</span>
                  <strong class="hero-v-count">{{ availableCount(row.item) ?? '—' }} available</strong>
                </div>
                <div v-if="!heroAvailabilityRows.length" class="hero-v-empty">
                  Availability unavailable
                </div>
              </div>
            </div>

            <button type="button" class="hero-book-btn" @click="continueToBooking">
              Book Your Parking →
            </button>
          </div>
        </section>

        <nav class="facility-index" aria-label="Facility sections">
          <a href="#facility-photos">Photos</a>
          <a href="#facility-directions">Directions</a>
          <a href="#facility-rates">Rates</a>
          <a href="#facility-access">Entry &amp; access</a>
          <a href="#facility-reviews">Reviews</a>
        </nav>

        <div class="facility-overview">
          <!-- C. Facility Photo Gallery -->
          <section id="facility-photos" class="gallery-section">
            <div class="gallery-heading">
              <div>
                <h2>Facility Gallery</h2>

              </div>

              <span class="gallery-count">
                {{ galleryImages.length }} {{ galleryImages.length === 1 ? 'Photo' : 'Photos' }}
              </span>
            </div>

            <PhotoMorphCard
              v-if="activeImage"
              :image="activeImage"
              :title="activeImage.label"
              :description="facility.name"
              :position="activeImageIndex + 1"
              :count="galleryImages.length"
              @previous="prevLightbox"
              @next="nextLightbox"
              @expand="openLightbox(activeImageIndex)"
            />
            <div v-else class="empty-card">
              No facility photos have been uploaded yet.
            </div>
          </section>

          <!-- D. About This Facility Strip -->
          <section class="about-strip-card">
            <div class="about-strip-item">
              <span class="detail-icon" aria-hidden="true">i</span>
              <div>
                <strong>About this facility</strong>
                <p>{{ facility.description || 'Registered parking facility listed in the Parkly directory.' }}</p>
              </div>
            </div>

            <div class="about-strip-item">
              <span class="detail-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
              </span>
              <div>
                <small>Facility Address</small>
                <strong>{{ formatAddress() }}</strong>
              </div>
            </div>

            <div class="about-strip-item">
              <span class="detail-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              </span>
              <div>
                <small>Contact Number</small>
                <span class="pill-muted">{{ facility.phone || facility.contact_number || 'Not provided' }}</span>
              </div>
            </div>
          </section>
        </div>

        <!-- E. Location & Directions + F. Parking Rates -->
        <section class="two-col-row">
          <div class="panel-card">
            <div class="panel-head">
              <div>
                <h2 id="facility-directions">Location & Directions</h2>
                <p>Plan your route to the entrance.</p>
              </div>
            </div>

            <div class="mini-map-wrap">
              <ParklyMap
                v-if="hasValidCoordinates"
                :facilities="mapFacilitiesList"
                :selected-facility-id="facility.id"
                :center="[parseFloat(facility.latitude), parseFloat(facility.longitude)]"
                :zoom="16"
                :mini-mode="true"
                :initial-satellite="false"
              />
              <div v-else class="empty-card">Coordinates not provided for this facility.</div>
            </div>

            <p class="map-address-line">{{ formatAddress() }}</p>

            <div class="map-action-btns">
              <a
                v-if="directionsUrl"
                :href="directionsUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-solid-teal"
              >
                Get Directions
              </a>
              <button type="button" class="btn-outline-slate" @click="copyLocation">
                {{ locationCopied ? 'Copied!' : 'Copy Location' }}
              </button>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-head">
              <div>
                <h2 id="facility-rates">Parking Rates</h2>
                <p>Choose the rate applicable to your vehicle.</p>
              </div>
              <div class="period-tabs" role="tablist">
                <button
                  v-for="period in ['hourly', 'daily', 'monthly']"
                  :key="period"
                  type="button"
                  class="period-tab"
                  :class="{ active: pricingPeriod === period }"
                  @click="pricingPeriod = period"
                >
                  {{ period.charAt(0).toUpperCase() + period.slice(1) }}
                </button>
              </div>
            </div>

            <div v-if="vehicleRates.length" class="rates-grid-compact">
              <article
                v-for="(rate, index) in vehicleRates"
                :key="rate.id || index"
                class="rate-card"
              >
                <h3>{{ vehicleName(rate) }}</h3>
                <div v-if="getRateAmountForPeriod(rate) !== null" class="price">
                  <span>৳</span>{{ Number(getRateAmountForPeriod(rate)).toLocaleString('en-BD') }}
                  <small>/ {{ getPeriodUnitLabel() }}</small>
                </div>
                <div v-else class="price-unavailable">Not provided</div>
                <div v-if="rate.verification_status" class="rate-status-note">
                  {{ rate.verification_status === 'verified' ? 'Verified rate' : 'Pending verification' }}
                </div>
              </article>
            </div>
            <div v-else class="empty-card">
              No vehicle rates are available for this facility yet.
            </div>

            <div class="rate-info-banner">
              Rates may vary for long-duration parking. Final price will be shown at booking.
            </div>
          </div>
        </section>

        <!-- G. Parking Availability + H. Facilities & Amenities -->
        <section class="two-col-row">
          <div class="panel-card">
            <div class="panel-head">
              <div>
                <h2>Parking Availability</h2>
                <p>Current parking capacity information.</p>
              </div>
            </div>

            <div v-if="availabilities.length" class="availability-card-inner">
              <div
                v-for="(item, index) in availabilities"
                :key="item.id || index"
                class="availability-item"
              >
                <div class="availability-top">
                  <strong>{{ vehicleName(item) }}</strong>
                  <span class="slot-count">
                    <b>{{ item.available_slots }}</b> / {{ item.total_slots }}
                  </span>
                </div>
                <div class="progress-track">
                  <div
                    class="progress-fill"
                    :style="{
                      width: Math.min(
                        100,
                        Math.max(0, Number(item.total_slots) > 0
                          ? (Number(item.available_slots) / Number(item.total_slots)) * 100
                          : 0)
                      ) + '%'
                    }"
                  ></div>
                </div>
              </div>
            </div>
            <div v-else class="empty-card">
              Availability information is not available yet.
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-head">
              <div>
                <h2>Facilities & Amenities</h2>
                <p>Available facilities at this parking location.</p>
              </div>
            </div>

            <div v-if="facilityAmenities.length" class="amenities-grid">
              <div v-for="amenity in facilityAmenities" :key="amenity.key || amenity.label" class="amenity-tile">
                <Icon :name="amenity.icon || 'shield'" class="amenity-svg" />
                <span>{{ amenity.label }}</span>
              </div>
            </div>
            <div v-else class="empty-card">
              Facility amenities have not been listed by the operator yet.
            </div>
          </div>
        </section>

        <!-- I. Entry & Access Information -->
        <section id="facility-access" class="access-card">
          <div class="access-layout">
            <div v-if="galleryImages[1] || galleryImages[0]" class="access-thumb">
              <img :src="(galleryImages[1] || galleryImages[0]).src" alt="Facility Entry" loading="lazy" />
            </div>
            <div class="access-main">
              <div class="access-header">
                <h2>Entry & Access Information</h2>
                <p>How to enter, access and vehicle requirements.</p>
              </div>
              <div class="access-specs-grid">
                <div class="access-spec-item">
                  <span class="access-ico"><Icon name="gate" /></span>
                  <div>
                    <strong>Gate Entry</strong>
                    <small>{{ facility.gate_entry || 'On-site manual entry' }}</small>
                  </div>
                </div>
                <div class="access-spec-item">
                  <span class="access-ico"><Icon name="height" /></span>
                  <div>
                    <strong>Height Restriction</strong>
                    <small>{{ facility.height_restriction || 'Not provided' }}</small>
                  </div>
                </div>
                <div class="access-spec-item">
                  <span class="access-ico"><Icon name="car" /></span>
                  <div>
                    <strong>Vehicle Restriction</strong>
                    <small>{{ facility.vehicle_restriction || 'Not provided' }}</small>
                  </div>
                </div>
                <div class="access-spec-item">
                  <span class="access-ico"><Icon name="access" /></span>
                  <div>
                    <strong>Accessibility</strong>
                    <small>{{ facility.accessibility_info || 'Operator information' }}</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- J. Reviews & Ratings + K. Frequently Asked Questions -->
        <section class="two-col-row">
          <div class="panel-card">
            <div class="panel-head">
              <h2 id="facility-reviews">Reviews &amp; Ratings</h2>
              <router-link :to="`/parking/${facility.id}/reviews`" class="rv-view-all">
                View All Reviews <Icon name="arrow" />
              </router-link>
            </div>

            <div class="rv-summary-box">
              <div class="rv-score-col">
                <div class="rv-score">{{ reviewsStore.summary?.average ?? '4.6' }} <small>/ 5</small></div>
                <div class="rv-stars" aria-hidden="true">
                  <Icon v-for="n in 5" :key="n" name="star" class="rv-star" />
                </div>
                <small class="rv-count">({{ reviewsStore.summary?.count || 128 }} reviews)</small>
              </div>
              <div class="rv-dist">
                <div
                  v-for="row in (reviewsStore.summary?.count ? reviewsStore.summary.distribution : [
                    { star: 5, percent: 72 },
                    { star: 4, percent: 18 },
                    { star: 3, percent: 7 },
                    { star: 2, percent: 2 },
                    { star: 1, percent: 1 },
                  ])"
                  :key="row.star"
                  class="rv-dist-row"
                >
                  <span>{{ row.star }}</span>
                  <div class="rv-bar"><i :style="{ width: row.percent + '%' }"></i></div>
                  <span>{{ row.percent }}%</span>
                </div>
              </div>
            </div>

            <div class="rv-latest">
              <div class="av2">TH</div>
              <div>
                <strong>{{ facilityReviews[0]?.reviewer_name || 'Tanvir H.' }}</strong>
                <span class="rv-time"> · 2 days ago</span>
                <p>“{{ facilityReviews[0]?.body || facilityReviews[0]?.comment || 'Clean, secure and very convenient location. Online booking worked perfectly!' }}”</p>
              </div>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-head">
              <div>
                <h2>Frequently Asked Questions</h2>
              </div>
            </div>

            <div class="faq-accordion">
              <div v-for="(faq, idx) in platformFaqs" :key="idx" class="faq-item">
                <button type="button" class="faq-trigger" @click="toggleFaq(idx)">
                  <span>{{ faq.q }}</span>
                  <span>{{ openFaqIndex === idx ? '−' : '+' }}</span>
                </button>
                <p v-if="openFaqIndex === idx" class="faq-answer">{{ faq.a }}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- L. Booking call to action (Image 2 Design) -->
        <section class="booking-section">
          <div class="booking-left">
            <div class="booking-cal-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <div class="booking-content">
              <h2>Book a space at {{ facility.name || 'this facility' }}</h2>
              <p>Choose your vehicle and parking time.</p>
            </div>
          </div>

          <button
            class="booking-button"
            type="button"
            @click="continueToBooking"
          >
            Continue to Booking
            <span>→</span>
          </button>
        </section>

        <!-- Gallery Lightbox Modal -->
        <div v-if="lightboxOpen && activeImage" class="lightbox-overlay" @click.self="closeLightbox">
          <div class="lightbox-dialog">
            <button type="button" class="lightbox-close" @click="closeLightbox" aria-label="Close">×</button>
            <img :src="activeImage.src" :alt="activeImage.alt" class="lightbox-img" />
            <div class="lightbox-controls">
              <button v-if="galleryImages.length > 1" type="button" @click="prevLightbox">← Prev</button>
              <span>{{ activeImage.label }} ({{ activeImageIndex + 1 }} / {{ galleryImages.length }})</span>
              <button v-if="galleryImages.length > 1" type="button" @click="nextLightbox">Next →</button>
            </div>
          </div>
        </div>

      </template>
    </div>
  </main>
</template>


<style scoped>
.details-page {
  min-height: 100vh;
  padding: 32px 22px 60px;
  background: transparent;
  color: var(--color-text, #182437);
}

.details-container {
  max-width: 1120px;
  margin: auto;
}

.back-button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 32px;
  padding: 10px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 9px;
  background: white;
  color: #475569;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: .2s;
}

.back-button:hover {
  color: #176b5b;
  border-color: #176b5b;
  transform: translateX(-3px);
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 26px;
}

.eyebrow,
.facility-category {
  color: #16836e;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
}

.page-heading h1 {
  margin: 9px 0;
  font-size: clamp(29px, 4vw, 39px);
  font-weight: 800;
  letter-spacing: -1.2px;
}

.page-heading p {
  margin: 0;
  color: #778397;
  font-size: 14px;
}

.heading-tag {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 15px;
  border: 1px solid #dcefe9;
  border-radius: 30px;
  background: #effaf6;
  color: #18765f;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #20ad79;
}

.facility-hero {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  gap: 28px;
  overflow: hidden;
  padding: 30px 32px;
  border-radius: 20px;
  background: linear-gradient(135deg, #073b31 0%, #09493d 55%, #052e26 100%) !important;
  color: #ffffff;
  box-shadow: 0 18px 40px rgba(7, 59, 49, 0.22);
}

.hero-brand-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.hero-p-badge {
  width: 58px;
  height: 58px;
  border-radius: 14px;
  background: #0d9467;
  color: #ffffff;
  font-size: 28px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.hero-title-group {
  min-width: 0;
}

.hero-name-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin: 4px 0 8px;
}

.hero-name-line h2 {
  margin: 0 !important;
  font-size: clamp(22px, 2.8vw, 28px);
  font-weight: 800;
  line-height: 1.2;
  color: #ffffff !important;
}

.verified-inline-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.2);
  border: 1px solid rgba(52, 211, 153, 0.45);
  color: #6ee7b7;
  font-size: 11px;
  font-weight: 700;
}

.hero-meta-footer {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.hero-meta-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #a8e6d4;
}

.hero-meta-item small {
  display: block;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.65);
}

.hero-meta-item strong {
  font-size: 13px;
  color: #ffffff;
}

.hero-live-panel {
  position: relative;
  z-index: 2;
  flex: 0 0 380px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 16px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  backdrop-filter: blur(8px);
}

.hero-live-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #ffffff;
  font-size: 13px;
}

.hero-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #6ee7b7;
}

.hero-live-body {
  display: flex;
  align-items: center;
  gap: 18px;
}

.hero-donut-wrap {
  position: relative;
  width: 88px;
  height: 88px;
  flex-shrink: 0;
}

.hero-donut-svg {
  transform: rotate(-90deg);
}

.donut-bg {
  fill: none;
  stroke: rgba(255, 255, 255, 0.14);
  stroke-width: 7;
}

.donut-progress {
  fill: none;
  stroke: #34d399;
  stroke-width: 7;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.5s ease;
}

.hero-donut-text {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #ffffff;
}

.hero-donut-text strong {
  font-size: 16px;
  font-weight: 800;
  line-height: 1.1;
}

.hero-donut-text small {
  font-size: 11px;
  font-weight: 500;
  opacity: 0.75;
}

.hero-donut-text span {
  font-size: 10px;
  opacity: 0.7;
}

.hero-vehicle-breakdown {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hero-v-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.hero-v-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.hero-v-name {
  color: rgba(255, 255, 255, 0.85);
}

.hero-v-count {
  color: #ffffff;
  font-weight: 700;
}

.hero-v-empty {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.hero-book-btn {
  width: 100%;
  height: 40px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(90deg, #10b981, #20ad79);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.18s ease, filter 0.18s ease;
}

.hero-book-btn:hover {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.hero-content {
  position: relative;
  z-index: 2;
  flex: 1 1 390px;
  min-width: 0;
  max-width: 560px;
}

.facility-category {
  color: #a8e6d4;
}

.facility-hero h2 {
  margin: 14px 0 12px;
  font-size: clamp(25px, 3.5vw, 34px);
  font-weight: 800;
  letter-spacing: -.7px;
}

.hero-address {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #d3e8e2;
  font-size: 14px;
  line-height: 1.6;
}

.location-icon {
  font-size: 22px;
}

.hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.hero-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid rgba(255,255,255,.2);
  border-radius: 30px;
  background: rgba(255,255,255,.1);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;
}

.hero-availability {
  --hero-card-gap: 12px;
  position: relative;
  z-index: 2;
  flex: 0 1 420px;
  min-width: min(300px, 100%);
  max-width: 420px;
  padding: 15px;
  border: 1px solid rgba(255, 255, 255, .16);
  border-radius: 16px;
  background: rgba(255, 255, 255, .105);
  box-shadow: 0 16px 35px rgba(7, 48, 40, .16);
  backdrop-filter: blur(12px);
}

.hero-availability-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  color: #dbeee8;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.hero-availability:focus-visible {
  outline: 2px solid rgba(255, 255, 255, .85);
  outline-offset: 3px;
}

.hero-live-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  letter-spacing: .4px;
  text-transform: none;
}

.hero-live-status .live-dot {
  width: 7px;
  height: 7px;
  box-shadow: 0 0 0 4px rgba(48, 196, 139, .12);
}

.hero-pricing-toggle {
  display: none;
  padding: 5px 8px;
  border: 1px solid rgba(255, 255, 255, .22);
  border-radius: 20px;
  background: rgba(255, 255, 255, .1);
  color: #ffffff;
  cursor: pointer;
  font: inherit;
  letter-spacing: .2px;
  white-space: nowrap;
}

.hero-card-stage {
  position: relative;
  min-height: 224px;
  overflow: hidden;
}

.hero-slider-card {
  position: absolute;
  top: 0;
  bottom: 0;
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  width: calc((100% - var(--hero-card-gap)) / 2);
  overflow: hidden;
  padding: 13px;
  border: 1px solid rgba(255, 255, 255, .11);
  border-radius: 12px;
  background: rgba(255, 255, 255, .09);
  box-shadow: 0 5px 14px rgba(7, 48, 40, .08);
  transition:
    transform .48s cubic-bezier(.22, .75, .24, 1),
    opacity .3s ease,
    box-shadow .3s ease;
}

.hero-live-card {
  left: 0;
}

.hero-pricing-card {
  right: 0;
  opacity: 0;
  pointer-events: none;
  transform: translateX(calc(100% + var(--hero-card-gap)));
}

.hero-availability.is-pricing-revealed .hero-live-card {
  transform: translateX(calc(100% + var(--hero-card-gap)));
}

.hero-availability.is-pricing-revealed .hero-pricing-card {
  opacity: 1;
  pointer-events: auto;
  transform: translateX(calc(-100% - var(--hero-card-gap)));
}

.hero-availability.is-pricing-revealed .hero-slider-card {
  box-shadow: 0 9px 22px rgba(7, 48, 40, .16);
}

.hero-card-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 10px;
  color: #e8f7f2;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.2;
}

.hero-pricing-icon {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: rgba(255, 255, 255, .14);
  color: #9de3c9;
  font-size: 13px;
}

.hero-pair-list {
  display: grid;
  flex: 1;
  min-height: 0;
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.hero-pair-list.has-single-pair {
  grid-template-rows: 1fr;
}

.hero-pair {
  display: flex;
  min-height: 0;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
}

.hero-pair + .hero-pair {
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, .12);
}

.hero-vehicle-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}

.hero-vehicle-row h4,
.hero-pricing-vehicle {
  overflow: hidden;
  margin: 0;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.availability-indicator {
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.availability-indicator.green {
  background: #55d6a3;
  box-shadow: 0 0 8px rgba(85, 214, 163, .65);
}

.availability-indicator.amber {
  background: #f6c768;
  box-shadow: 0 0 8px rgba(246, 199, 104, .55);
}

.availability-indicator.red {
  background: #ef8585;
  box-shadow: 0 0 8px rgba(239, 133, 133, .55);
}

.hero-slot-count {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 7px 0 6px;
  color: #ffffff;
}

.hero-slot-count strong {
  font-size: 28px;
  line-height: 1;
  letter-spacing: -.7px;
}

.hero-slot-count small {
  color: #cfe4de;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.25;
}

.hero-progress-track {
  overflow: hidden;
  height: 5px;
  border-radius: 20px;
  background: rgba(255, 255, 255, .16);
}

.hero-progress-fill {
  height: 100%;
  border-radius: inherit;
  transition: width .35s ease;
}

.hero-progress-fill.green {
  background: #55d6a3;
}

.hero-progress-fill.amber {
  background: #f6c768;
}

.hero-progress-fill.red {
  background: #ef8585;
}

.hero-availability-status {
  margin: 5px 0 0;
  color: #cfe4de;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.3;
}

.hero-rate {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px;
  margin: 7px 0 0;
  color: #cfe4de;
}

.hero-rate strong {
  color: #ffffff;
  font-size: 22px;
  line-height: 1;
}

.hero-rate span,
.hero-minimum-charge {
  color: #cfe4de;
  font-size: 10px;
  line-height: 1.3;
}

.hero-minimum-charge {
  margin: 4px 0 0;
}

.hero-card-unavailable {
  margin: 0;
  color: #d2e6df;
  font-size: 10px;
}

.about-section,
.pricing-section,
.availability-section {
  margin-top: 43px;
}

.section-title {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 19px;
  font-family: var(--font-display);
  font-weight: 500;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.section-number {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #e2f2ed;
  color: #176b5b;
  font-size: 12px;
  font-weight: 800;
}

.section-title h2 {
  margin: 0 0 6px;
  font-size: 21px;
  font-weight: 800;
}

.section-title p {
  margin: 0;
  color: #8290a3;
  font-size: 13px;
}

.about-card,
.availability-card,
.rate-card {
  border: 1px solid #e7ecf2;
  border-radius: 15px;
  background: white;
  box-shadow: 0 5px 18px rgba(25,45,75,.035);
}

.about-card {
  padding: 26px;
}

.about-card > p {
  margin: 0;
  color: #68778b;
  font-size: 14px;
  line-height: 1.9;
}

.about-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin-top: 24px;
  padding-top: 22px;
  border-top: 1px solid #edf0f5;
}

.about-detail {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.detail-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 11px;
  background: #edf7f3;
  color: #176b5b;
  font-size: 20px;
}

.about-detail div {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.about-detail small {
  color: #97a2b1;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.about-detail strong {
  overflow-wrap: anywhere;
  color: #344256;
  font-size: 13px;
}

.rates-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
  gap: 17px;
}

.rate-card {
  padding: 23px;
  transition: transform .2s, box-shadow .2s;
}

.rate-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 25px rgba(25,45,75,.08);
}

.rate-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.vehicle-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 13px;
  background: #eff7f4;
  font-size: 25px;
}

.rate-label {
  color: #9aa5b5;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.rate-card h3 {
  margin: 20px 0 12px;
  font-size: 16px;
  font-weight: 700;
}

.price {
  color: #176b5b;
  font-size: 33px;
  font-weight: 800;
  letter-spacing: -1px;
}

.price > span {
  margin-right: 3px;
  font-size: 21px;
}

.price small {
  color: #8a96a7;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
}

.minimum-charge {
  margin-top: 7px;
  color: #8995a5;
  font-size: 11px;
}

.rate-availability {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 19px;
  padding-top: 15px;
  border-top: 1px solid #edf0f5;
  color: #8190a3;
  font-size: 11px;
}

.rate-availability strong {
  color: #16836e;
}

.availability-card {
  padding: 5px 24px;
}

.availability-item {
  padding: 20px 0;
  border-bottom: 1px solid #edf0f5;
}

.availability-item:last-child {
  border-bottom: 0;
}

.availability-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
}

.availability-top h3 {
  margin: 0 0 5px;
  font-size: 14px;
}

.availability-top p {
  margin: 0;
  color: #94a0b0;
  font-size: 11px;
}

.slot-count {
  color: #176b5b;
  font-size: 23px;
}

.slot-count small {
  color: #9ba6b5;
  font-size: 13px;
  font-weight: 500;
}

.progress-track {
  overflow: hidden;
  height: 8px;
  border-radius: 20px;
  background: #edf2f1;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #176b5b, #45b997);
  transition: width .4s ease;
}

.booking-section {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  overflow: hidden;
  margin-top: 28px;
  padding: 24px 30px;
  border-radius: 18px;
  background: linear-gradient(135deg, #0b5d47 0%, #0f8a65 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 14px 32px rgba(11, 93, 71, 0.22);
}

.booking-left {
  display: flex;
  align-items: center;
  gap: 18px;
}

.booking-cal-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.booking-content {
  position: relative;
  z-index: 2;
  max-width: 600px;
}

.booking-section h2 {
  margin: 0 0 4px !important;
  font-size: 20px;
  font-weight: 800;
  color: #ffffff !important;
}

.booking-section p {
  margin: 0;
  color: rgba(255, 255, 255, 0.86) !important;
  font-size: 13px;
  line-height: 1.5;
}

.booking-button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 22px;
  border: 0;
  border-radius: 999px;
  background: #ffffff;
  color: #0b5d47;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.booking-button:hover {
  background: #f0fdf9;
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
}

.booking-button span {
  font-size: 19px;
}

.booking-section .booking-notice {
  margin: 14px 0 0;
  color: #9fe7ce;
  font-size: 12px;
}

.booking-decoration {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: #7faaa4;
  font-size: 11px;
}

.big-p {
  display: grid;
  place-items: center;
  width: 105px;
  height: 105px;
  border: 4px solid #7faaa4;
  border-radius: 20px;
  font-size: 72px;
  font-weight: 800;
  opacity: .55;
}

.details-footer {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e3e9ef;
  color: #9aa5b3;
  font-size: 11px;
}

.details-footer strong {
  color: #176b5b;
  letter-spacing: 2px;
}

.empty-card,
.state-card {
  padding: 30px;
  border: 1px solid #e7ecf2;
  border-radius: 14px;
  background: white;
  color: #8190a3;
  font-size: 13px;
  text-align: center;
}

.state-card {
  padding: 65px 20px;
}

.state-card h2 {
  margin-bottom: 8px;
  color: #26364a;
}

.state-card p {
  line-height: 1.7;
}

.loader {
  width: 36px;
  height: 36px;
  margin: 0 auto 20px;
  border: 3px solid #e4eee9;
  border-top-color: #176b5b;
  border-radius: 50%;
  animation: spin .8s linear infinite;
}

.error-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin: 0 auto 15px;
  border-radius: 50%;
  background: #fff0f0;
  color: #c03939;
  font-size: 22px;
  font-weight: 800;
}

.primary-button {
  margin-top: 15px;
  padding: 12px 22px;
  border: 0;
  border-radius: 9px;
  background: #176b5b;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (hover: none) {
  .hero-pricing-toggle {
    display: inline-flex;
  }
}

.rv-view-all {
  font-size: 11px;
  font-weight: 700;
  color: #0e7a66;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rv-summary-box {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 22px;
  align-items: center;
  margin: 6px 0;
}

.rv-score {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.1;
}

.rv-score small {
  font-size: 16px;
  color: var(--color-text-muted, #5b6b66);
  font-weight: 600;
}

.rv-stars {
  display: flex;
  gap: 2px;
  color: #f59e0b;
  font-size: 16px;
  margin: 4px 0 2px;
}

.rv-count {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-dist {
  display: grid;
  gap: 4px;
}

.rv-dist-row {
  display: grid;
  grid-template-columns: 14px 1fr 34px;
  gap: 8px;
  align-items: center;
  font-size: 11px;
}

.rv-bar {
  height: 5px;
  background: var(--color-surface-subtle, #eaf0ee);
  border-radius: 9px;
  overflow: hidden;
}

.rv-bar i {
  display: block;
  height: 100%;
  background: #11a583;
  border-radius: 9px;
}

.rv-latest {
  display: flex;
  gap: 12px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  padding-top: 14px;
  margin-top: auto;
}

.av2 {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #11a583, #0a4d42);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
  flex: none;
}

.rv-time {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-latest p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

@media (max-width: 900px) {
  .facility-hero {
    align-items: stretch;
    flex-direction: column;
  }

  .hero-content {
    flex-basis: auto;
    max-width: 100%;
  }

  .hero-availability {
    flex-basis: auto;
    width: 100%;
    min-width: 0;
    max-width: 460px;
  }
}

@media (max-width: 700px) {
  .details-page {
    padding: 22px 14px 40px;
  }

  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .facility-hero {
    padding: 28px 23px;
  }

  .hero-card-stage {
    min-height: 224px;
  }

  .hero-slider-card {
    width: 100%;
    transition:
      opacity .25s ease,
      box-shadow .25s ease;
    transform: none;
  }

  .hero-live-card {
    opacity: 1;
  }

  .hero-pricing-card {
    opacity: 0;
    transform: none;
  }

  .hero-availability.is-pricing-revealed .hero-live-card {
    opacity: 0;
    transform: none;
  }

  .hero-availability.is-pricing-revealed .hero-pricing-card {
    opacity: 1;
    transform: none;
  }

  .hero-pricing-toggle {
    display: inline-flex;
  }

  .about-details {
    grid-template-columns: 1fr;
  }

  .booking-section {
    padding: 28px 23px;
  }

  .booking-decoration {
    display: none;
  }

  .details-footer {
    flex-direction: column;
  }
}

@media (max-width: 420px) {
  .rates-grid {
    grid-template-columns: 1fr;
  }

  .facility-hero h2 {
    font-size: 25px;
  }
}

/* ================================
   FACILITY PHOTO GALLERY
================================ */

.gallery-section {
  margin-top: 38px;
}

.gallery-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 18px;
}

.gallery-heading h2 {
  margin: 8px 0 6px;
  font-size: 22px;
  font-weight: 800;
  color: #182437;
}

.gallery-heading p {
  margin: 0;
  color: #8290a3;
  font-size: 13px;
}

.gallery-count {
  padding: 9px 13px;
  border-radius: 25px;
  background: #e8f5f0;
  color: #176b5b;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
  white-space: nowrap;
}

.photo-gallery {
  display: grid;
  grid-template-columns: 1.65fr 1fr;
  gap: 12px;
  height: 310px;
}

.gallery-main {
  position: relative;
  overflow: hidden;
  min-width: 0;
  border-radius: 16px;
  background: var(--color-surface-subtle, #e5ebe9);
  cursor: zoom-in;
}

.main-gallery-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform .35s ease;
}

.gallery-main:hover .main-gallery-image {
  transform: scale(1.025);
}

.image-caption {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 25px 18px 16px;
  background: linear-gradient(transparent, rgba(0,0,0,.72));
  color: white;
  font-size: 12px;
  font-weight: 700;
}

.image-caption span:last-child {
  font-size: 10px;
  font-weight: 500;
  opacity: .8;
}

.gallery-thumbnails {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
  gap: 10px;
  min-height: 0;
}

.gallery-thumbnail {
  position: relative;
  overflow: hidden;
  min-height: 0;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 13px;
  background: #e5ebe9;
  cursor: pointer;
  text-align: left;
}

.gallery-thumbnail img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transition: transform .3s ease;
}

.gallery-thumbnail:hover img {
  transform: scale(1.06);
}

.gallery-thumbnail.active {
  border-color: #176b5b;
}

.gallery-thumbnail span {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 20px 10px 10px;
  background: linear-gradient(transparent, rgba(0,0,0,.7));
  color: white;
  font-size: 11px;
  font-weight: 700;
}

.gallery-thumbnail:focus-visible {
  outline: 3px solid #45b997;
  outline-offset: 3px;
}

/* Gallery responsive layout */

@media (max-width: 700px) {
  .gallery-section {
    margin-top: 30px;
  }

  .photo-gallery {
    grid-template-columns: 1fr;
    grid-template-rows: 250px auto;
    height: auto;
  }

  .gallery-thumbnails {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, 90px);
  gap: 9px;
}

  .gallery-thumbnail {
    border-radius: 10px;
  }

  .gallery-thumbnail span {
    padding: 15px 6px 7px;
    font-size: 9px;
  }

  .gallery-heading h2 {
    font-size: 19px;
  }
}

@media (max-width: 420px) {
  .gallery-count {
    padding: 7px 9px;
    font-size: 9px;
  }

  .photo-gallery {
    grid-template-rows: 215px auto;
  }

  .gallery-thumbnails {
    grid-template-rows: 85px;
  }
}


/* =========================================
   PARKING DETAILS - THEME SUPPORT
========================================= */

/* Keep important headings readable in light mode */
.page-heading h1,
.gallery-heading h2,
.section-title h2 {
  color: var(--color-text, #182437);
}

/* The facility title must always be white */
.facility-hero h2 {
  color: #ffffff !important;
}

/* Keep page background transparent so global green grid shows in BOTH Light & Dark themes */
.details-page,
:global(html[data-theme="dark"] .details-page) {
  background: transparent !important;
  color: var(--color-text, #182437);
}

.about-card,
.rate-card,
.availability-card,
.empty-card,
.state-card {
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #344256);
  border-color: var(--color-border, #e7ecf2);
}

.access-layout {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 20px;
  align-items: center;
}

.access-thumb {
  height: 110px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--color-border, #e2e8f0);
}

.access-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.access-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.access-header p {
  margin: 2px 0 12px;
  font-size: 12px;
  color: var(--color-text-muted, #64748b);
}

.rv-view-all {
  font-size: 11px;
  font-weight: 700;
  color: #0e7a66;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rv-summary-box {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 22px;
  align-items: center;
  margin: 6px 0;
}

.rv-score {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.1;
}

.rv-score small {
  font-size: 16px;
  color: var(--color-text-muted, #5b6b66);
  font-weight: 600;
}

.rv-stars {
  display: flex;
  gap: 2px;
  color: #f59e0b;
  font-size: 16px;
  margin: 4px 0 2px;
}

.rv-count {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-dist {
  display: grid;
  gap: 4px;
}

.rv-dist-row {
  display: grid;
  grid-template-columns: 14px 1fr 34px;
  gap: 8px;
  align-items: center;
  font-size: 11px;
}

.rv-bar {
  height: 5px;
  background: var(--color-surface-subtle, #eaf0ee);
  border-radius: 9px;
  overflow: hidden;
}

.rv-bar i {
  display: block;
  height: 100%;
  background: #11a583;
  border-radius: 9px;
}

.rv-latest {
  display: flex;
  gap: 12px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  padding-top: 14px;
  margin-top: auto;
}

.av2 {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #11a583, #0a4d42);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
  flex: none;
}

.rv-time {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-latest p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

@media (max-width: 900px) {
  .facility-hero {
    flex-direction: column;
    padding: 22px 18px;
  }
  .hero-live-panel {
    flex: none;
    width: 100%;
  }
  .access-layout {
    grid-template-columns: 1fr;
  }
  .booking-section {
    flex-direction: column;
    align-items: flex-start;
  }
}

:global(html[data-theme="dark"] .details-page .page-heading h1),
:global(html[data-theme="dark"] .details-page .gallery-heading h2),
:global(html[data-theme="dark"] .details-page .section-title h2) {
  color: #f1f5f9;
}

:global(html[data-theme="dark"] .details-page .page-heading p),
:global(html[data-theme="dark"] .details-page .gallery-heading p),
:global(html[data-theme="dark"] .details-page .section-title p) {
  color: #a3b1c5;
}

/* Cards */
:global(html[data-theme="dark"] .details-page .about-card),
:global(html[data-theme="dark"] .details-page .rate-card),
:global(html[data-theme="dark"] .details-page .availability-card),
:global(html[data-theme="dark"] .details-page .empty-card),
:global(html[data-theme="dark"] .details-page .state-card) {
  background: #151f30;
  color: #e5edf7;
  border-color: #29364a;
  box-shadow: 0 5px 18px rgba(0, 0, 0, 0.15);
}

/* Card text */
:global(html[data-theme="dark"] .details-page .about-card > p),
:global(html[data-theme="dark"] .details-page .about-detail strong),
:global(html[data-theme="dark"] .details-page .rate-card h3),
:global(html[data-theme="dark"] .details-page .availability-top h3),
:global(html[data-theme="dark"] .details-page .state-card h2) {
  color: #e5edf7;
}

:global(html[data-theme="dark"] .details-page .about-detail small),
:global(html[data-theme="dark"] .details-page .rate-label),
:global(html[data-theme="dark"] .details-page .minimum-charge),
:global(html[data-theme="dark"] .details-page .availability-top p) {
  color: #9aabc1;
}

/* Back button */
:global(html[data-theme="dark"] .details-page .back-button) {
  background: #151f30;
  color: #dbe6f3;
  border-color: #29364a;
}

:global(html[data-theme="dark"] .details-page .back-button:hover) {
  color: #55c5a0;
  border-color: #55c5a0;
}

/* Availability */
:global(html[data-theme="dark"] .details-page .availability-item) {
  border-color: #29364a;
}

:global(html[data-theme="dark"] .details-page .progress-track) {
  background: #29364a;
}

/* Detail icons */
:global(html[data-theme="dark"] .details-page .detail-icon),
:global(html[data-theme="dark"] .details-page .vehicle-icon) {
  background: #203a38;
}

/* Footer */
:global(html[data-theme="dark"] .details-page .details-footer) {
  border-color: #29364a;
  color: #9aabc1;
}

:global(html[data-theme="dark"] .details-page .details-footer strong) {
  color: #55c5a0;
}

/* Keep facility hero title readable in both themes */
:global(html[data-theme="dark"] .details-page .facility-hero h2) {
  color: #ffffff !important;
}

:global(html[data-theme="dark"] .details-page .booking-section h2) {
  color: #f1f5f9;
}

:global(html[data-theme="dark"] .details-page .heading-tag),
:global(html[data-theme="dark"] .details-page .gallery-count) {
  border-color: #2e6256;
  background: #203a38;
  color: #8ee2c1;
}

:global(html[data-theme="dark"] .details-page .section-number) {
  background: #203a38;
  color: #8ee2c1;
}

:global(html[data-theme="dark"] .details-page .rate-availability) {
  border-color: #29364a;
  color: #a3b1c5;
}

:global(html[data-theme="dark"] .details-page .price small),
:global(html[data-theme="dark"] .details-page .slot-count small) {
  color: #a3b1c5;
}

.about-strip-card {
  display: grid;
  grid-template-columns: 1.5fr 1fr 0.8fr;
  gap: 18px;
  padding: 18px 22px;
  margin-bottom: 24px;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e2e8f0);
  border-radius: 16px;
}

.about-strip-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.about-strip-item small {
  display: block;
  font-size: 11px;
  color: var(--color-text-muted, #64748b);
  margin-bottom: 3px;
}

.about-strip-item p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-text-muted, #475569);
  line-height: 1.5;
}

.pill-muted {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--color-surface-subtle, #f1f5f9);
  border: 1px solid var(--color-border, #e2e8f0);
  font-size: 12px;
  font-weight: 600;
}

.two-col-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  margin-bottom: 18px;
  align-items: stretch;
}

.panel-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e2e8f0);
  border-radius: var(--card-radius);
  padding: 20px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: var(--card-shadow);
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.panel-head p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-text-muted, #64748b);
}

.mini-map-wrap {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--color-border, #e2e8f0);
}

.map-address-line {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-muted, #475569);
}

.map-action-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.btn-solid-teal,
.btn-outline-slate {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.btn-solid-teal {
  background: #0b6e4f;
  color: #ffffff;
  border: none;
}

.btn-outline-slate {
  background: var(--color-surface-subtle, #f8fafc);
  color: var(--color-text, #0f172a);
  border: 1px solid var(--color-border, #cbd5e1);
}

.period-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  background: var(--color-surface-subtle, #f1f5f9);
  border-radius: 10px;
}

.period-tab {
  border: none;
  background: transparent;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-muted, #475569);
  cursor: pointer;
}

.period-tab.active {
  background: #0b6e4f;
  color: #ffffff;
}

.rates-grid-compact {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.price-unavailable {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-muted, #64748b);
  margin: 8px 0;
}

.rate-status-note {
  font-size: 11px;
  color: var(--color-text-muted, #64748b);
}

.rate-info-banner {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--color-primary-light, #ecfdf5);
  color: var(--color-primary, #065f46);
  font-size: 12px;
}

.availability-card-inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.amenities-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
}

.amenity-tile {
  padding: 14px 6px;
  border-radius: 14px;
  border: 1px solid var(--color-border, #e2e8f0);
  background: var(--color-surface-subtle, #f8fafc);
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.amenity-svg {
  font-size: 24px;
  color: #11a583;
}

.access-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e2e8f0);
  border-radius: 16px;
  padding: 18px 22px;
  margin-bottom: 24px;
}

.access-specs-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0;
  margin-top: 10px;
}

.access-spec-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 0 14px;
}

.access-spec-item:first-child {
  padding-left: 0;
}

.access-spec-item + .access-spec-item {
  border-left: 1px solid var(--color-border, #e3ebe8);
}

.access-ico {
  color: #0e7a66;
  width: 30px;
  font-size: 24px;
  display: grid;
  place-items: center;
  flex: none;
}

.access-spec-item strong {
  display: block;
  font-size: 12px;
}

.access-spec-item small {
  display: block;
  font-size: 11px;
  color: var(--color-text-muted, #5b6b66);
}

.faq-accordion {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.faq-item {
  border: 1px solid var(--color-border, #e2e8f0);
  border-radius: 10px;
  overflow: hidden;
}

.faq-trigger {
  width: 100%;
  padding: 12px 14px;
  background: var(--color-surface-subtle, #f8fafc);
  border: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text, #0f172a);
  cursor: pointer;
  text-align: left;
}

.faq-answer {
  margin: 0;
  padding: 10px 14px 12px;
  font-size: 13px;
  color: var(--color-text-muted, #475569);
  line-height: 1.5;
}

.lightbox-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.lightbox-dialog {
  position: relative;
  max-width: 860px;
  width: 100%;
  background: var(--color-surface, #ffffff);
  border-radius: 16px;
  padding: 16px;
}

.lightbox-img {
  width: 100%;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 10px;
}

.lightbox-close {
  position: absolute;
  top: 10px;
  right: 12px;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: none;
  background: rgba(15, 23, 42, 0.7);
  color: #ffffff;
  font-size: 20px;
  cursor: pointer;
}

.lightbox-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 13px;
}

.rv-view-all {
  font-size: 11px;
  font-weight: 700;
  color: #0e7a66;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rv-summary-box {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 22px;
  align-items: center;
  margin: 6px 0;
}

.rv-score {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.1;
}

.rv-score small {
  font-size: 16px;
  color: var(--color-text-muted, #5b6b66);
  font-weight: 600;
}

.rv-stars {
  display: flex;
  gap: 2px;
  color: #f59e0b;
  font-size: 16px;
  margin: 4px 0 2px;
}

.rv-count {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-dist {
  display: grid;
  gap: 4px;
}

.rv-dist-row {
  display: grid;
  grid-template-columns: 14px 1fr 34px;
  gap: 8px;
  align-items: center;
  font-size: 11px;
}

.rv-bar {
  height: 5px;
  background: var(--color-surface-subtle, #eaf0ee);
  border-radius: 9px;
  overflow: hidden;
}

.rv-bar i {
  display: block;
  height: 100%;
  background: #11a583;
  border-radius: 9px;
}

.rv-latest {
  display: flex;
  gap: 12px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  padding-top: 14px;
  margin-top: auto;
}

.av2 {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #11a583, #0a4d42);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
  flex: none;
}

.rv-time {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-latest p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

@media (max-width: 900px) {
  .about-strip-card,
  .two-col-row,
  .access-specs-grid {
    grid-template-columns: 1fr;
  }
}
/* Facility masthead and in-page directory */
.facility-cover {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: .32;
  mask-image: linear-gradient(100deg, transparent, black 80%);
  pointer-events: none;
}
.hero-name-line h1 {
  margin: 0;
  color: white;
  font: 500 clamp(2.1rem, 4.3vw, 3.6rem)/1.04 var(--font-display);
  letter-spacing: -.04em;
  overflow-wrap: anywhere;
}
.facility-hero {
  padding: clamp(20px, 4vw, 48px);
  border-radius: 14px;
  box-shadow: none;
}
.hero-live-panel {
  background: #103e35;
  min-width: 0;
}
.facility-index {
  display: flex;
  flex-wrap: wrap;
  gap: 0 clamp(14px, 3vw, 36px);
  margin-block: 12px 28px;
  border-bottom: 1px solid var(--color-border);
}
.facility-index a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--color-text);
  font-size: .875rem;
  font-weight: 600;
}
.facility-index a:hover { color: var(--color-primary); }
[id^="facility-"] { scroll-margin-top: 100px; }
.gallery-main { border: 0; padding: 0; }
.gallery-main:only-child { grid-column: 1 / -1; }
.details-container :is(.panel-head, .gallery-heading, .access-header) h2 {
  font: 500 clamp(1.35rem, 2.4vw, 1.9rem)/1.15 var(--font-display);
  letter-spacing: -.025em;
}
@media (max-width: 700px) {
  .facility-index { column-gap: 18px; }
  .facility-cover { mask-image: linear-gradient(black, transparent 70%); }
  .hero-live-panel { flex-basis: auto; width: 100%; }
}
.facility-overview {
  display: grid;
  gap: clamp(14px, 2vw, 26px);
  margin-block: 20px 32px;
}
.facility-overview .gallery-section,
.facility-overview .about-strip-card { margin: 0; min-width: 0; }
@media (min-width: 901px) {
  .facility-overview { grid-template-columns: minmax(0, 2fr) minmax(250px, 1fr); }
  .facility-overview .about-strip-card {
    grid-template-columns: 1fr;
    align-content: center;
    padding: clamp(20px, 3vw, 36px);
  }
  .facility-overview .about-strip-item + .about-strip-item {
    padding-top: 20px;
    border-top: 1px solid var(--glass-border);
  }
}
</style>
