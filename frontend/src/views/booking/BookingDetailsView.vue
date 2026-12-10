<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import api from '../../services/api'
import { bookingService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'
import { dhakaFacilities } from '../../data/dhakaFacilities'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const facility = ref(null)
const loading = ref(true)
const isSubmitting = ref(false)
const errorMsg = ref('')

// Initialize today's local date (YYYY-MM-DD) based on browser's local time zone
function getTodayLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getNextHourTime() {
  const now = new Date()
  const nextHour = (now.getHours() + 1) % 24
  return `${String(nextHour).padStart(2, '0')}:00`
}

// ── Form State ──────────────────────────────────────────────────────────
const selectedVehicleTypeId = ref(null)
const plateNumber = ref('')
const vehicleModel = ref('')
const vehicleColor = ref('')
const parkingDate = ref(getTodayLocalDate())
const parkingTime = ref(getNextHourTime())
const durationHours = ref(3) // default 3 hours
const bayPreference = ref('standard')
const specialNotes = ref('')

const durationOptions = [
  { hours: 1, label: '1 Hour (Short stay)' },
  { hours: 2, label: '2 Hours (Standard meeting)' },
  { hours: 3, label: '3 Hours (Recommended)' },
  { hours: 4, label: '4 Hours (Half day)' },
  { hours: 6, label: '6 Hours' },
  { hours: 8, label: '8 Hours (Full work day)' },
  { hours: 12, label: '12 Hours (Extended stay)' },
  { hours: 24, label: '24 Hours (Full day & night)' },
]

// ── Professional Customer & Driver Information ──────────────────────────
const customerInfo = reactive({
  name: '',
  email: '',
  phone: '',
  drivingLicense: '',
  emergencyContact: '',
  nidLast4: '',
})

function syncUserInfo() {
  if (authStore.user) {
    if (authStore.user.name) customerInfo.name = authStore.user.name
    if (authStore.user.phone) customerInfo.phone = authStore.user.phone
    if (authStore.user.email) customerInfo.email = authStore.user.email
  } else {
    customerInfo.name = 'Adnan Rahman'
    customerInfo.email = 'driver@parkly.com.bd'
    customerInfo.phone = '+880 1712-345678'
    plateNumber.value = 'DHA-11-2024'
    vehicleModel.value = 'Toyota Allion 2021'
    vehicleColor.value = 'Pearl White'
    customerInfo.drivingLicense = 'DK-84920194'
    customerInfo.emergencyContact = '+880 1819-998877'
  }
}

watch(() => authStore.user, syncUserInfo, { immediate: true })

const vehicleRates = computed(() => {
  return facility.value?.vehicle_rates || facility.value?.vehicleRates || []
})

function resolveVehicleTypeId(r, index) {
  if (r.vehicle_type_id) return Number(r.vehicle_type_id)
  if (r.vehicle_type?.id) return Number(r.vehicle_type.id)
  const slug = String(r.vehicle_type?.slug || '').toLowerCase()
  const name = String(r.vehicle_type?.name || '').toLowerCase()
  if (slug === 'car' || name.includes('car') || name.includes('sedan')) return 1
  if (slug === 'suv' || name.includes('suv') || name.includes('4x4')) return 2
  if (slug === 'bike' || name.includes('bike') || name.includes('motor')) return 3
  if (slug === 'ev' || name.includes('ev')) return 4
  return r.id || index + 1
}

function isHourlyRate(r) {
  const u = String(r.rate_unit || 'hour').toLowerCase()
  return u === 'hour' || u === 'hourly'
}

// Compute rates from the loaded facility (prefer hourly rate per vehicle type, keep all vehicles)
const displayRates = computed(() => {
  if (vehicleRates.value.length > 0) {
    const byVehicle = new Map()
    vehicleRates.value.forEach((r, idx) => {
      const vId = resolveVehicleTypeId(r, idx)
      const existing = byVehicle.get(vId)
      if (!existing || (!isHourlyRate(existing) && isHourlyRate(r))) {
        byVehicle.set(vId, {
          id: r.id || vId,
          vehicle_type_id: vId,
          vehicle_type: r.vehicle_type || { name: 'Vehicle', slug: 'car' },
          rate_amount: Number(r.rate_amount) || 50,
          rate_unit: isHourlyRate(r) ? 'hour' : (r.rate_unit || 'hour'),
        })
      }
    })
    return Array.from(byVehicle.values())
  }
  return [
    { id: 1, vehicle_type_id: 1, vehicle_type: { name: 'Car / Sedan', slug: 'car' }, rate_amount: 50, rate_unit: 'hour' },
    { id: 2, vehicle_type_id: 2, vehicle_type: { name: 'SUV / 4x4', slug: 'suv' }, rate_amount: 70, rate_unit: 'hour' },
    { id: 3, vehicle_type_id: 3, vehicle_type: { name: 'Motorbike', slug: 'bike' }, rate_amount: 20, rate_unit: 'hour' },
  ]
})

const selectedRate = computed(() => {
  return displayRates.value.find(
    (r) => String(r.vehicle_type_id) === String(selectedVehicleTypeId.value)
  ) || displayRates.value[0]
})

// Dynamic Expected Exit calculation
const expectedExitTime = computed(() => {
  if (!parkingTime.value) return '01:00 PM'
  const [hrs, mins] = parkingTime.value.split(':').map(Number)
  const exitDate = new Date()
  exitDate.setHours(hrs + Number(durationHours.value), mins)
  return exitDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
})

// Dynamic Pricing
const parkingCharge = computed(() => {
  const rate = Number(selectedRate.value?.rate_amount || 50)
  return rate * Number(durationHours.value)
})

async function loadFacility() {
  loading.value = true
  try {
    // A stale local ID may not exist in a reseeded database. Keep the matching
    // local facility as a fallback so its stable name is still sent on booking.
    const localFacility = dhakaFacilities.find(
      (item) => String(item.id) === String(route.params.facilityId)
    )
    if (localFacility) {
      facility.value = localFacility
    }

    // 1. If facility object was passed in query, use it first
    if (route.query.facility) {
      try {
        facility.value = JSON.parse(route.query.facility)
      } catch (e) {
        console.warn('Could not parse facility query param:', e)
      }
    }

    // 2. Query Laravel API for latest facility details
    const res = await api.get(`/api/v1/facilities/${route.params.facilityId}`)
    const apiData = res.data?.data || res.data
    if (apiData && apiData.name) {
      facility.value = apiData
    }
  } catch (err) {
    // If static frontend ID (e.g. 1..36) doesn't match DB auto-increment ID (37..84), resolve by name or fallback
    try {
      const q = facility.value?.name ? `?q=${encodeURIComponent(facility.value.name)}` : ''
      let listRes = await api.get(`/api/v1/facilities${q}`)
      let list = listRes.data?.data || []
      if (list.length === 0 && q) {
        listRes = await api.get('/api/v1/facilities')
        list = listRes.data?.data || []
      }
      if (list.length > 0) {
        facility.value = list[0]
      }
    } catch {
      console.warn('Facility API load error, maintaining current facility state:', err)
    }
  } finally {
    if (displayRates.value.length > 0 && !selectedVehicleTypeId.value) {
      selectedVehicleTypeId.value = displayRates.value[0].vehicle_type_id
    }
    loading.value = false
  }
}

async function handleContinue() {
  isSubmitting.value = true
  errorMsg.value = ''

  try {
    const payload = {
      parking_facility_id: facility.value?.id || Number(route.params.facilityId) || 1,
      // The database ID can differ from the local fallback dataset after reseeding.
      // Send stable identifiers so the API can resolve the correct database records.
      parking_facility_name: facility.value?.name || '',
      vehicle_type_id: selectedRate.value?.vehicle_type_id || 1,
      vehicle_type_slug: selectedRate.value?.vehicle_type?.slug || '',
      vehicle_plate_number: plateNumber.value.trim() || 'DHA-11-2024',
      customer_name: customerInfo.name.trim() || 'Adnan Rahman',
      customer_phone: customerInfo.phone.trim() || '+880 1712-345678',
      customer_email: customerInfo.email.trim() || 'driver@parkly.com.bd',
      planned_start_at: `${parkingDate.value} ${parkingTime.value}:00`,
      duration_minutes: Number(durationHours.value) * 60,
    }

    const bookingRes = await bookingService.createBooking(payload)
    const newBooking = bookingRes.data?.data || bookingRes.data
    router.push(`/booking/${newBooking.id}/review`)
  } catch (err) {
    console.error('Failed to create booking:', err)
    errorMsg.value = err.response?.data?.message || 'Failed to initialize booking with server.'
  } finally {
    isSubmitting.value = false
  }
}

onMounted(loadFacility)
</script>

<template>
  <main class="booking-view-page">
    <div class="booking-view-container">
      <!-- 4-Stage Stepper Header -->
      <CheckoutProgress :current-step="1" />

      <!-- Page Headings -->
      <div class="page-title-box">
        <div class="title-meta-badge">STAGE 01 &bull; VEHICLE &amp; DRIVER REGISTRATION</div>
        <h1>Reserve Parking Bay</h1>
        <p>Complete your vehicle verification, reservation schedule, and driver contact profile for <strong>{{ facility?.name }}</strong>.</p>
      </div>

      <div v-if="loading" class="checkout-loading">
        <div class="spinner"></div>
        <p>Loading real-time bay availability and pricing...</p>
      </div>

      <div v-else class="two-column-layout">
        <!-- LEFT COLUMN: Comprehensive Forms -->
        <section class="booking-form-col">
          <!-- A. Selected Parking Facility Card -->
          <div class="card-panel facility-active-card">
            <div class="facility-card-top-header">
              <span class="panel-section-label">Selected Parking Facility</span>
              <span class="facility-live-indicator">
                <span class="ping-dot"></span> Automated Boom Barrier Linked
              </span>
            </div>
            <div class="facility-summary-row">
              <div class="facility-thumb">
                <img src="/images/vehicles/car-960.webp" alt="Facility Photo" class="thumb-img" />
              </div>
              <div class="facility-info">
                <h3>{{ facility?.name || 'Selected Parking Facility' }}</h3>
                <p class="fac-address">{{ facility?.address_text || facility?.location?.name || 'Dhaka, Bangladesh' }}</p>
                <div class="facility-meta-chips">
                  <span class="badge-chip green">
                    <span class="dot"></span>
                    {{ facility?.is_active ? 'Monitored & Insured' : 'Active' }}
                  </span>
                  <span class="badge-chip outline">Zone ID #{{ facility?.id || route.params.facilityId }}</span>
                  <span class="badge-chip outline">CCTV 24/7 Security</span>
                  <span class="badge-chip outline">Covered Parking Bay</span>
                </div>
              </div>
            </div>
          </div>

          <!-- B. Select Vehicle Type & Comprehensive Details -->
          <div class="card-panel mt-4">
            <span class="panel-section-label">1. Vehicle Classification &amp; Identification</span>
            <div class="vehicle-types-grid">
              <button
                v-for="rate in displayRates"
                :key="rate.vehicle_type_id"
                type="button"
                class="vehicle-card-btn"
                :class="{ 'is-selected': selectedVehicleTypeId === rate.vehicle_type_id }"
                @click="selectedVehicleTypeId = rate.vehicle_type_id"
              >
                <div class="vehicle-card-check" v-if="selectedVehicleTypeId === rate.vehicle_type_id">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
                <div class="vehicle-icon-box">
                  <!-- SUV / 4x4 -->
                  <svg v-if="rate.vehicle_type?.slug === 'suv' || rate.vehicle_type?.name?.toLowerCase().includes('suv')" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 17h14v-5l-2-5H7L5 12v5z"/>
                    <path d="M3 12h18"/>
                    <circle cx="7.5" cy="17" r="2"/>
                    <circle cx="16.5" cy="17" r="2"/>
                  </svg>
                  <!-- Motorbike -->
                  <svg v-else-if="rate.vehicle_type?.slug === 'bike' || rate.vehicle_type?.name?.toLowerCase().includes('bike')" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="5.5" cy="17.5" r="3"/>
                    <circle cx="18.5" cy="17.5" r="3"/>
                    <path d="M15 6h3l2 5h-4l-4 6H5.5"/>
                    <path d="M8 17.5L11 11h4"/>
                  </svg>
                  <!-- EV -->
                  <svg v-else-if="rate.vehicle_type?.slug === 'ev' || rate.vehicle_type?.name?.toLowerCase().includes('ev')" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  <!-- Car / Sedan -->
                  <svg v-else width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
                    <circle cx="7" cy="17" r="2"/>
                    <circle cx="17" cy="17" r="2"/>
                  </svg>
                </div>
                <strong class="vehicle-title">{{ rate.vehicle_type?.name }}</strong>
                <span class="vehicle-rate-teal font-mono">৳{{ Number(rate.rate_amount) }}/{{ rate.rate_unit || 'hr' }}</span>
              </button>
            </div>

            <!-- Vehicle Identification Triple Grid -->
            <div class="vehicle-info-triple-grid mt-4">
              <div class="input-field-group">
                <label for="plateNumber">
                  License Plate Number <span class="req-star">*</span>
                </label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="2" y="7" width="20" height="10" rx="2"/>
                      <path d="M6 12h12"/>
                    </svg>
                  </span>
                  <input
                    id="plateNumber"
                    type="text"
                    v-model="plateNumber"
                    placeholder="e.g. DHA-11-2024"
                    class="styled-text-input uppercase font-mono"
                    required
                  />
                </div>
                <span class="field-hint">Automated Number Plate Recognition (ANPR).</span>
              </div>

              <div class="input-field-group">
                <label for="vehicleModel">
                  Make &amp; Model <span class="req-star">*</span>
                </label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
                      <line x1="7" y1="7" x2="7.01" y2="7"/>
                    </svg>
                  </span>
                  <input
                    id="vehicleModel"
                    type="text"
                    v-model="vehicleModel"
                    placeholder="e.g. Toyota Allion / Premio"
                    class="styled-text-input"
                    required
                  />
                </div>
                <span class="field-hint">Helps gate marshals verify incoming car.</span>
              </div>

              <div class="input-field-group">
                <label for="vehicleColor">
                  Vehicle Exterior Color
                </label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
                    </svg>
                  </span>
                  <input
                    id="vehicleColor"
                    type="text"
                    v-model="vehicleColor"
                    placeholder="e.g. Pearl White / Silver"
                    class="styled-text-input"
                  />
                </div>
                <span class="field-hint">Visual confirmation on arrival.</span>
              </div>
            </div>
          </div>

          <!-- C. Parking Schedule & Bay Preference -->
          <div class="card-panel mt-4">
            <span class="panel-section-label">2. Reservation Schedule &amp; Bay Preference</span>
            <div class="schedule-grid">
              <div class="input-field-group">
                <label for="parkingDate">Parking Date <span class="req-star">*</span></label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                  </span>
                  <input
                    id="parkingDate"
                    type="date"
                    v-model="parkingDate"
                    class="styled-text-input"
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="parkingTime">Entry Window Start <span class="req-star">*</span></label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                  </span>
                  <input
                    id="parkingTime"
                    type="time"
                    v-model="parkingTime"
                    class="styled-text-input"
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="duration">Stay Duration <span class="req-star">*</span></label>
                <select id="duration" v-model="durationHours" class="styled-text-input custom-select">
                  <option v-for="opt in durationOptions" :key="opt.hours" :value="opt.hours">
                    {{ opt.label }}
                  </option>
                </select>
              </div>

              <div class="input-field-group">
                <label>Expected Barrier Exit</label>
                <div class="styled-text-input readonly-box font-mono">
                  {{ expectedExitTime }}
                </div>
              </div>
            </div>

            <!-- Bay Preference Dropdown -->
            <div class="bay-preference-row mt-4">
              <div class="input-field-group">
                <label for="bayPref">Bay Allocation Preference</label>
                <select id="bayPref" v-model="bayPreference" class="styled-text-input custom-select">
                  <option value="standard">Standard Covered Bay (Near Entry/Exit)</option>
                  <option value="ground">Ground Level Easy Access (No Ramp)</option>
                  <option value="wide">Wide Bay (Extra Door Clearance for SUVs/Kids)</option>
                  <option value="ev">Near EV Charging Port (Subject to connector availability)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- D. Driver Contact & Security Identity -->
          <div class="card-panel mt-4">
            <span class="panel-section-label">3. Driver Profile &amp; Emergency Verification</span>
            <div class="contact-grid">
              <div class="input-field-group">
                <label for="fullName">Primary Driver Name <span class="req-star">*</span></label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  </span>
                  <input
                    id="fullName"
                    type="text"
                    v-model="customerInfo.name"
                    placeholder="Full legal name"
                    class="styled-text-input"
                    required
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="phoneNo">Primary Mobile Number <span class="req-star">*</span></label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                  </span>
                  <input
                    id="phoneNo"
                    type="tel"
                    v-model="customerInfo.phone"
                    placeholder="+880 1712-345678"
                    class="styled-text-input font-mono"
                    required
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="emailAddr">Tax Invoice Email <span class="req-star">*</span></label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                  </span>
                  <input
                    id="emailAddr"
                    type="email"
                    v-model="customerInfo.email"
                    placeholder="driver@parkly.com.bd"
                    class="styled-text-input"
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="drivingLicense">Driving License No. (BRTA)</label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2"/>
                      <circle cx="8" cy="11" r="2"/>
                      <path d="M14 10h4"/>
                      <path d="M14 14h4"/>
                    </svg>
                  </span>
                  <input
                    id="drivingLicense"
                    type="text"
                    v-model="customerInfo.drivingLicense"
                    placeholder="e.g. DK-84920194"
                    class="styled-text-input font-mono uppercase"
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="emergencyContact">Emergency Phone</label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      <line x1="12" y1="8" x2="12" y2="12"/>
                      <line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                  </span>
                  <input
                    id="emergencyContact"
                    type="tel"
                    v-model="customerInfo.emergencyContact"
                    placeholder="+880 1819-998877"
                    class="styled-text-input font-mono"
                  />
                </div>
              </div>

              <div class="input-field-group">
                <label for="notes">Marshal Note / Gate Request</label>
                <div class="input-with-icon">
                  <span class="icon-prefix" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                      <line x1="16" y1="13" x2="8" y2="13"/>
                      <line x1="16" y1="17" x2="8" y2="17"/>
                    </svg>
                  </span>
                  <input
                    id="notes"
                    type="text"
                    v-model="specialNotes"
                    placeholder="e.g. Arriving with infant stroller"
                    class="styled-text-input"
                  />
                </div>
              </div>
            </div>
          </div>

          <div v-if="errorMsg" class="error-banner mt-4">
            {{ errorMsg }}
          </div>
        </section>

        <!-- RIGHT COLUMN: Booking Summary (Sticky) -->
        <aside class="booking-summary-col">
          <div class="sticky-sidebar card-panel">
            <h3 class="summary-title">Booking Summary</h3>
            <p class="summary-facility-name">{{ facility?.name || 'Selected Facility' }}</p>

            <div class="summary-rows-list">
              <div class="summary-row">
                <span class="sum-label">Vehicle</span>
                <span class="sum-val">{{ selectedRate?.vehicle_type?.name }}</span>
              </div>

              <div class="summary-row">
                <span class="sum-label">Rate</span>
                <span class="sum-val font-mono">৳{{ Number(selectedRate?.rate_amount) }} / hr</span>
              </div>

              <div class="summary-row">
                <span class="sum-label">Duration</span>
                <span class="sum-val">{{ durationHours }} Hours</span>
              </div>

              <div class="summary-row">
                <span class="sum-label">Parking Charge</span>
                <span class="sum-val font-mono">৳{{ parkingCharge.toLocaleString() }}</span>
              </div>

              <div class="summary-divider"></div>

              <div class="summary-row total-highlight">
                <span class="total-label">Estimated Total</span>
                <span class="total-amount font-mono">৳{{ parkingCharge.toLocaleString() }}</span>
              </div>
            </div>

            <!-- Submit Button -->
            <button
              type="button"
              class="btn-checkout-primary"
              :disabled="isSubmitting"
              @click="handleContinue"
            >
              <span>{{ isSubmitting ? 'Securing Bay Hold...' : 'Continue to Review' }}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>

            <!-- Trust Indicator -->
            <div class="trust-indicator">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span>15-Minute Concurrency Bay Lock Guaranteed</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.booking-view-page {
  min-height: 100vh;
  background-color: #f7fafc;
  padding: 32px 24px 64px;
  color: #1e293b;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

.booking-view-container {
  max-width: 1080px;
  margin: 0 auto;
}

.checkout-loading {
  text-align: center;
  padding: 80px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(13, 148, 136, 0.2);
  border-top-color: #0d9488;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.page-title-box {
  margin-bottom: 28px;
}

.title-meta-badge {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.8px;
  color: #0d9488;
  margin-bottom: 4px;
}

.page-title-box h1 {
  font-size: 26px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 6px 0;
}

.page-title-box p {
  font-size: 14px;
  color: #64748b;
  margin: 0;
}

/* Two-column Layout */
.two-column-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 28px;
  align-items: start;
}

@media (max-width: 900px) {
  .two-column-layout {
    grid-template-columns: 1fr;
  }
}

.card-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.mt-4 {
  margin-top: 18px;
}

.facility-card-top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.facility-live-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #0d9488;
  background: #f0fdfa;
  padding: 3px 8px;
  border-radius: 12px;
  border: 1px solid #ccfbf1;
}

.ping-dot {
  width: 6px;
  height: 6px;
  background: #0d9488;
  border-radius: 50%;
}

.panel-section-label {
  display: block;
  font-size: 13.5px;
  font-weight: 700;
  color: #1e293b;
}

/* Facility Summary */
.facility-summary-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.facility-thumb {
  width: 76px;
  height: 52px;
  border-radius: 8px;
  overflow: hidden;
  background: #0f172a;
  flex-shrink: 0;
}

.thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.facility-info h3 {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.fac-address {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 8px 0;
}

.facility-meta-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.badge-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
}

.badge-chip.green {
  background: #f0fdf4;
  color: #16a34a;
  border: 1px solid #bbf7d0;
}

.badge-chip.green .dot {
  width: 6px;
  height: 6px;
  background: #16a34a;
  border-radius: 50%;
}

.badge-chip.outline {
  background: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

/* Vehicle Types Grid */
.vehicle-types-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

@media (max-width: 600px) {
  .vehicle-types-grid {
    grid-template-columns: 1fr;
  }
}

.vehicle-card-btn {
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;
}

.vehicle-card-btn:hover {
  border-color: #cbd5e1;
}

.vehicle-card-btn.is-selected {
  border-color: #0d9488;
  background: #f0fdfa;
}

.vehicle-card-check {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 18px;
  height: 18px;
  background: #0d9488;
  color: #ffffff;
  border-radius: 50%;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vehicle-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #475569;
  margin-bottom: 8px;
}

.vehicle-card-btn.is-selected .vehicle-icon-box {
  color: #0d9488;
}

.vehicle-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 2px;
}

.vehicle-rate-teal {
  font-size: 13px;
  font-weight: 700;
  color: #0d9488;
}

.vehicle-info-triple-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

@media (max-width: 750px) {
  .vehicle-info-triple-grid {
    grid-template-columns: 1fr;
  }
}

.field-hint {
  font-size: 11.5px;
  color: #94a3b8;
  margin-top: 2px;
}

/* Inputs & Form layout */
.input-field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.input-field-group label {
  font-size: 13px;
  font-weight: 600;
  color: #475569;
}

.req-star {
  color: #ef4444;
}

.input-with-icon {
  position: relative;
  display: flex;
  align-items: center;
}

.icon-prefix {
  position: absolute;
  left: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  pointer-events: none;
}

.styled-text-input {
  width: 100%;
  height: 42px;
  padding: 0 12px 0 38px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  color: #0f172a;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  box-sizing: border-box;
}

.styled-text-input:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.15);
}

.custom-select {
  padding-left: 12px;
  cursor: pointer;
}

.readonly-box {
  display: flex;
  align-items: center;
  padding-left: 14px;
  background: #f8fafc;
  color: #475569;
  font-weight: 600;
}

.schedule-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}

@media (max-width: 750px) {
  .schedule-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.contact-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

@media (max-width: 750px) {
  .contact-grid {
    grid-template-columns: 1fr;
  }
}

.bay-preference-row {
  border-top: 1px solid #f1f5f9;
  padding-top: 14px;
}

.error-banner {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 13.5px;
}

/* Right Column: Booking Summary */
.summary-title {
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.summary-facility-name {
  font-size: 13.5px;
  color: #64748b;
  margin: 0 0 20px 0;
}

.summary-rows-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 22px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #475569;
}

.sum-val {
  color: #0f172a;
  font-weight: 600;
}

.summary-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 6px 0;
}

.total-highlight {
  align-items: baseline;
  padding-top: 4px;
}

.total-label {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.total-amount {
  font-size: 24px;
  font-weight: 800;
  color: #0d9488;
}

.btn-checkout-primary {
  width: 100%;
  background: #0d9488;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 14px 20px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(13, 148, 136, 0.2);
}

.btn-checkout-primary:hover:not(:disabled) {
  background: #0f766e;
  box-shadow: 0 4px 8px rgba(13, 148, 136, 0.3);
}

.btn-checkout-primary:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.trust-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
  margin-top: 18px;
}

.trust-indicator svg {
  color: #0d9488;
}

/* Dark mode adjustments */
[data-theme='dark'] .booking-view-page {
  background-color: #0b1120;
  color: #f1f5f9;
}

[data-theme='dark'] .card-panel {
  background-color: #1e293b;
  border-color: #334155;
}

[data-theme='dark'] .page-title-box h1,
[data-theme='dark'] .panel-section-label,
[data-theme='dark'] .facility-info h3,
[data-theme='dark'] .vehicle-title,
[data-theme='dark'] .summary-title,
[data-theme='dark'] .sum-val,
[data-theme='dark'] .total-label {
  color: #f8fafc;
}

[data-theme='dark'] .styled-text-input {
  background-color: #0f172a;
  border-color: #334155;
  color: #f8fafc;
}

[data-theme='dark'] .vehicle-card-btn {
  background-color: #0f172a;
  border-color: #334155;
}

[data-theme='dark'] .vehicle-card-btn.is-selected {
  background-color: rgba(13, 148, 136, 0.15);
  border-color: #0d9488;
}

[data-theme='dark'] .readonly-box {
  background-color: #0f172a;
  color: #94a3b8;
}
</style>
