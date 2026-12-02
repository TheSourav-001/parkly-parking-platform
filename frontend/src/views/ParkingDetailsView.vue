<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../services/api'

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

// Shared photo gallery for all mock parking facilities
const galleryImages = [
  {
    src: '/images/parking/parking-main.jpg',
    alt: 'Modern parking garage interior',
    label: 'Main parking area',
  },
  {
    src: '/images/parking/parking-entrance.jpg',
    alt: 'Parking garage entrance',
    label: 'Garage entrance',
  },
  {
    src: '/images/parking/parking-outdoor.jpg',
    alt: 'Outdoor parking area',
    label: 'Outdoor parking',
  },
  {
    src: '/images/parking/parking-ev.jpg',
    alt: 'Electric vehicle charging area',
    label: 'EV charging',
  },
]

const activeImage = ref(galleryImages[0])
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
    : 'Vehicle'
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

async function loadFacility() {
  loading.value = true
  error.value = ''
  facility.value = null

  const passedFacility = route.query.facility
  if (passedFacility) {
    try {
      facility.value = JSON.parse(passedFacility)
    } catch (parseError) {
      console.error('Failed to use passed parking facility data:', parseError)
    }
  }

  try {
    const response = await api.get(
      `/api/v1/facilities/${route.params.id}`
    )

    const refreshedFacility = response.data?.data || response.data
    if (refreshedFacility) {
      facility.value = refreshedFacility
    } else if (!facility.value) {
      throw new Error('The facility API returned no data')
    }
  } catch (err) {
    console.error('Failed to load parking facility:', err)

    if (!facility.value) {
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

        <!-- Page heading -->
        <section class="page-heading">
          <div>
            <span class="eyebrow">PARKLY PARKING DIRECTORY</span>
            <h1>Parking Details</h1>
            <p>Everything you need to know before choosing your parking space.</p>
          </div>

          <div class="heading-tag">
            <span class="live-dot"></span>
            Facility Information
          </div>
        </section>

        <!-- Facility overview -->
        <section class="facility-hero">

          <div class="hero-content">
            <span class="facility-category">PARKING FACILITY</span>

            <h2>{{ facility.name || 'Parking Facility' }}</h2>

            <p class="hero-address">
              <span class="location-icon">⌖</span>
              {{ formatAddress() }}
            </p>

            <div class="hero-tags">
              <span class="hero-tag">
                <span class="live-dot"></span>
                {{ facility.status || 'Registered' }}
              </span>
              <span class="hero-tag">Facility #{{ facility.id }}</span>
            </div>
          </div>

          <div
            ref="heroAvailabilityPanel"
            class="hero-availability"
            :class="{ 'is-pricing-revealed': heroPricingRevealed }"
            role="region"
            aria-label="Facility availability and pricing"
            tabindex="0"
            @pointerenter="handleHeroPointerEnter"
            @pointerleave="handleHeroPointerLeave"
            @focusin="showHeroPricingOnFocus"
            @focusout="hideHeroPricingOnFocusOut"
          >
            <div class="hero-availability-heading">
              <span>LIVE AVAILABILITY</span>
              <span class="hero-live-status">
                <span class="live-dot"></span>
                Live
              </span>
              <button
                class="hero-pricing-toggle"
                type="button"
                :aria-pressed="heroPricingRevealed"
                @click="heroPricingRevealed = !heroPricingRevealed"
              >
                {{ heroPricingRevealed ? 'Show availability' : 'View pricing' }}
              </button>
            </div>

            <div class="hero-card-stage">
              <article class="hero-slider-card hero-live-card">
                <h3 class="hero-card-title">Live Availability</h3>

                <div
                  v-if="heroAvailabilityRows.length"
                  class="hero-pair-list"
                  :class="{ 'has-single-pair': heroAvailabilityRows.length === 1 }"
                >
                  <div
                    v-for="row in heroAvailabilityRows"
                    :key="`availability-${row.key}`"
                    class="hero-pair"
                  >
                    <div class="hero-vehicle-row">
                      <h4>{{ row.name }}</h4>
                      <span
                        class="availability-indicator"
                        :class="availabilityTone(row.item)"
                        aria-hidden="true"
                      ></span>
                    </div>

                    <div class="hero-slot-count">
                      <strong>{{ availableCount(row.item) ?? '—' }}</strong>
                      <small>/ {{ totalCount(row.item) ?? '—' }} spaces</small>
                    </div>
                    <div class="hero-progress-track">
                      <div
                        class="hero-progress-fill"
                        :class="availabilityTone(row.item)"
                        :style="{ width: availabilityPercent(row.item) + '%' }"
                      ></div>
                    </div>
                    <p class="hero-availability-status">
                      {{ availabilityStatus(row.item) }}
                    </p>
                  </div>
                </div>

                <p v-else class="hero-card-unavailable">
                  Availability unavailable
                </p>
              </article>

              <article class="hero-slider-card hero-pricing-card">
                <h3 class="hero-card-title">
                  <span class="hero-pricing-icon" aria-hidden="true">৳</span>
                  Vehicle Pricing
                </h3>

                <div
                  v-if="heroVehiclePairs.length"
                  class="hero-pair-list"
                  :class="{ 'has-single-pair': heroVehiclePairs.length === 1 }"
                >
                  <div
                    v-for="pair in heroVehiclePairs"
                    :key="`pricing-${pair.key}`"
                    class="hero-pair"
                  >
                    <h4 class="hero-pricing-vehicle">{{ pair.name }}</h4>
                    <template v-if="formatHeroRate(pair.rate) !== null">
                      <p class="hero-rate">
                        <strong>৳{{ formatHeroRate(pair.rate) }}</strong>
                        <span v-if="heroRateUnit(pair.rate)">/ {{ heroRateUnit(pair.rate) }}</span>
                      </p>
                      <p
                        v-if="formatHeroMinimumCharge(pair.rate) !== null"
                        class="hero-minimum-charge"
                      >
                        Minimum ৳{{ formatHeroMinimumCharge(pair.rate) }}
                      </p>
                    </template>
                    <p v-else class="hero-card-unavailable">Rate unavailable</p>
                  </div>
                </div>

                <p v-else class="hero-card-unavailable">
                  Rate unavailable
                </p>
              </article>
            </div>
          </div>

        </section>

        <!-- Facility Photo Gallery -->
<section class="gallery-section">
  <div class="gallery-heading">
    <div>
      <span class="eyebrow">FACILITY GALLERY</span>
      <h2>Explore the parking space</h2>
      <p>Take a closer look at the parking facilities.</p>
    </div>

    <span class="gallery-count">
      {{ galleryImages.length }} PHOTOS
    </span>
  </div>

  <div class="photo-gallery">
    <!-- Main image -->
    <div class="gallery-main">
      <img
        :src="activeImage.src"
        :alt="activeImage.alt"
        class="main-gallery-image"
      />

      <div class="image-caption">
        <span>{{ activeImage.label }}</span>
        <span>Parkly Gallery</span>
      </div>
    </div>

    <!-- Thumbnail images -->
    <div class="gallery-thumbnails">
      <button
        v-for="(image, index) in galleryImages"
        :key="image.src"
        type="button"
        class="gallery-thumbnail"
        :class="{ active: activeImage.src === image.src }"
        @click="activeImage = image"
        :aria-label="`View ${image.label}`"
      >
        <img :src="image.src" :alt="image.alt" />
        <span>{{ image.label }}</span>
      </button>
    </div>
  </div>
</section>

        <!-- About -->
        <section class="about-section">
          <div class="section-title">
            <span class="section-number">01</span>
            <div>
              <h2>About this facility</h2>
              <p>Get to know your selected parking location.</p>
            </div>
          </div>

          <div class="about-card">
            <p>
              {{ facility.description ||
                'No additional description has been provided for this parking facility.' }}
            </p>

            <div class="about-details">
              <div class="about-detail">
                <span class="detail-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                </span>
                <div>
                  <small>LOCATION</small>
                  <strong>{{ formatAddress() }}</strong>
                </div>
              </div>

              <div class="about-detail">
                <span class="detail-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                </span>
                <div>
                  <small>CONTACT NUMBER</small>
                  <strong>
                    {{ facility.phone || facility.contact_number || 'Not provided' }}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Pricing -->
        <section class="pricing-section">
          <div class="section-title">
            <span class="section-number">02</span>
            <div>
              <h2>Parking rates</h2>
              <p>Choose the rate applicable to your vehicle.</p>
            </div>
          </div>

          <div v-if="vehicleRates.length" class="rates-grid">
            <article
              v-for="(rate, index) in vehicleRates"
              :key="rate.id || index"
              class="rate-card"
            >
              <div class="rate-card-top">
                <div class="vehicle-icon" aria-hidden="true">
                  <svg v-if="vehicleName(rate).toLowerCase().includes('bike') || vehicleName(rate).toLowerCase().includes('motorcycle')" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="5.5" cy="17.5" r="3"/>
                    <circle cx="18.5" cy="17.5" r="3"/>
                    <path d="M15 6h3l2 5h-4l-4 6H5.5"/>
                    <path d="M8 17.5L11 11h4"/>
                  </svg>
                  <svg v-else width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
                    <circle cx="7" cy="17" r="2"/>
                    <circle cx="17" cy="17" r="2"/>
                  </svg>
                </div>
                <span class="rate-label">VEHICLE RATE</span>
              </div>

              <h3>{{ vehicleName(rate) }}</h3>

              <div class="price">
                <span>৳</span>{{ Number(rate.rate_amount || 0).toLocaleString('en-BD') }}
                <small>/ {{ rate.rate_unit || 'hour' }}</small>
              </div>

              <div v-if="rate.min_charge_amount" class="minimum-charge">
                Minimum charge: ৳{{ rate.min_charge_amount }}
              </div>

              <div
                v-if="getAvailability(rate.vehicle_type_id ?? rate.vehicleType?.id)"
                class="rate-availability"
              >
                <span>Available spaces</span>
                <strong>
                  {{ getAvailability(rate.vehicle_type_id ?? rate.vehicleType?.id).available_slots }}
                  / {{ getAvailability(rate.vehicle_type_id ?? rate.vehicleType?.id).total_slots }}
                </strong>
              </div>
            </article>
          </div>

          <div v-else class="empty-card">
            No vehicle rates are available for this facility yet.
          </div>
        </section>

        <!-- Availability -->
        <section class="availability-section">
          <div class="section-title">
            <span class="section-number">03</span>
            <div>
              <h2>Parking availability</h2>
              <p>Current parking capacity information.</p>
            </div>
          </div>

          <div v-if="availabilities.length" class="availability-card">
            <div
              v-for="(item, index) in availabilities"
              :key="item.id || index"
              class="availability-item"
            >
              <div class="availability-top">
                <div>
                  <h3>{{ vehicleName(item) }}</h3>
                  <p>Available parking spaces</p>
                </div>

                <strong class="slot-count">
                  {{ item.available_slots }}
                  <small>/ {{ item.total_slots }}</small>
                </strong>
              </div>

              <div class="progress-track">
                <div
                  class="progress-fill"
                  :style="{
                    width: Math.min(
                      100,
                      Math.max(0, Number(item.total_slots) > 0
                        ? Number(item.available_slots) / Number(item.total_slots) * 100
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
        </section>

        <!-- Booking call to action -->
        <section class="booking-section">
          <div class="booking-content">
            <span class="booking-eyebrow">YOUR PARKING JOURNEY STARTS HERE</span>
            <h2>Ready to park your vehicle?</h2>
            <p>
              Continue to the booking process when the reservation module
              becomes available.
            </p>

            <button
              class="booking-button"
              type="button"
              @click="continueToBooking"
            >
              Continue to Booking
              <span>→</span>
            </button>

            <p v-if="bookingNotice" class="booking-notice">
              {{ bookingNotice }}
            </p>
          </div>

          <div class="booking-decoration">
            <div class="big-p">P</div>
            <span>Park smarter with Parkly</span>
          </div>
        </section>

        <footer class="details-footer">
          <strong>PARKLY</strong>
          <span>Find your space. Park with confidence.</span>
        </footer>

      </template>
    </div>
  </main>
</template>


<style scoped>
.details-page {
  min-height: 100vh;
  padding: 32px 22px 60px;
  background: #f5f7fb;
  color: #182437;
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
  align-items: center;
  gap: 28px;
  overflow: hidden;
  min-height: 235px;
  padding: 38px 42px;
  border-radius: 19px;
  background: linear-gradient(115deg, #103c38, #176b5b 65%, #238a72);
  color: white;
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
  min-width: 300px;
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
  gap: 25px;
  overflow: hidden;
  margin-top: 47px;
  padding: 38px 40px;
  border-radius: 18px;
  background: #102f35;
  color: white;
}

.booking-content {
  position: relative;
  z-index: 2;
  max-width: 600px;
}

.booking-eyebrow {
  color: #75d7b9;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.7px;
}

.booking-section h2 {
  margin: 13px 0 10px;
  font-size: clamp(23px, 3vw, 30px);
}

.booking-section p {
  color: #c0d2d1;
  font-size: 13px;
  line-height: 1.8;
}

.booking-button {
  display: inline-flex;
  align-items: center;
  gap: 20px;
  margin-top: 13px;
  padding: 14px 21px;
  border: 0;
  border-radius: 9px;
  background: #55c5a0;
  color: #103b34;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: .2s;
}

.booking-button:hover {
  background: #79dbb9;
  transform: translateY(-2px);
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
  grid-template-columns: 1.8fr 1fr;
  gap: 14px;
  height: 370px;
}

.gallery-main {
  position: relative;
  overflow: hidden;
  min-width: 0;
  border-radius: 16px;
  background: #e5ebe9;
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
  grid-template-rows: repeat(4, 1fr);
  gap: 9px;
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
.facility-hero h2,
.gallery-heading h2,
.section-title h2,
.booking-section h2 {
  color: #182437;
}

/* The facility title must always be white
   because its background is green */
.facility-hero h2 {
  color: #ffffff !important;
}

/* LIGHT THEME */
.details-page {
  background: #f5f7fb;
  color: #182437;
}

.about-card,
.rate-card,
.availability-card,
.empty-card,
.state-card {
  background: #ffffff;
  color: #344256;
  border-color: #e7ecf2;
}

.page-heading h1,
.gallery-heading h2,
.section-title h2 {
  color: #182437;
}

.about-card > p {
  color: #68778b;
}

.about-detail strong {
  color: #344256;
}

/* DARK THEME */
:global(html[data-theme="dark"] .details-page) {
  background: #0b1220;
  color: #e5edf7;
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
</style>
