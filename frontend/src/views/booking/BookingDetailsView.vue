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
const savedVehicles = ref([])
const selectedSavedVehicleId = ref('')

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

const selectedVehicleTypeId = ref(null)
const plateNumber = ref('')
const vehicleModel = ref('')
const parkingDate = ref(getTodayLocalDate())
const parkingTime = ref(getNextHourTime())
const durationHours = ref(2)

const fieldErrors = reactive({
  plateNumber: '',
  name: '',
  phone: '',
  email: '',
})

const durationOptions = [
  { hours: 1, label: '1 Hour' },
  { hours: 2, label: '2 Hours' },
  { hours: 3, label: '3 Hours' },
  { hours: 4, label: '4 Hours' },
  { hours: 6, label: '6 Hours' },
  { hours: 8, label: '8 Hours (Work day)' },
  { hours: 12, label: '12 Hours' },
  { hours: 24, label: '24 Hours (Full day)' },
]

const customerInfo = reactive({
  name: '',
  email: '',
  phone: '',
})

function syncUserInfo() {
  if (authStore.user) {
    if (!customerInfo.name && authStore.user.name) customerInfo.name = authStore.user.name
    if (!customerInfo.phone && authStore.user.phone) customerInfo.phone = authStore.user.phone
    if (!customerInfo.email && authStore.user.email) customerInfo.email = authStore.user.email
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
    { id: 2, vehicle_type_id: 2, vehicle_type: { name: 'SUV / Crossover', slug: 'suv' }, rate_amount: 70, rate_unit: 'hour' },
    { id: 3, vehicle_type_id: 3, vehicle_type: { name: 'Motorcycle', slug: 'bike' }, rate_amount: 20, rate_unit: 'hour' },
  ]
})

const selectedRate = computed(() => {
  return displayRates.value.find(
    (r) => String(r.vehicle_type_id) === String(selectedVehicleTypeId.value)
  ) || displayRates.value[0]
})

const expectedExitTime = computed(() => {
  if (!parkingTime.value) return '—'
  const [hrs, mins] = parkingTime.value.split(':').map(Number)
  const exitDate = new Date()
  exitDate.setHours(hrs + Number(durationHours.value), mins, 0, 0)
  return exitDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
})

const parkingCharge = computed(() => {
  const rate = Number(selectedRate.value?.rate_amount || 50)
  return rate * Number(durationHours.value)
})

function applySavedVehicle(vehicleId) {
  selectedSavedVehicleId.value = String(vehicleId || '')
  if (!vehicleId) return
  const found = savedVehicles.value.find((v) => String(v.id) === String(vehicleId))
  if (!found) return
  plateNumber.value = found.plate_number || ''
  fieldErrors.plateNumber = ''
  if (found.nickname) vehicleModel.value = found.nickname
  const matchingRate = displayRates.value.find(
    (r) => Number(r.vehicle_type_id) === Number(found.vehicle_type_id)
  )
  if (matchingRate) {
    selectedVehicleTypeId.value = matchingRate.vehicle_type_id
  }
}

async function loadSavedVehicles() {
  if (!authStore.isAuthenticated) return
  try {
    const res = await api.get('/api/v1/driver/vehicles')
    savedVehicles.value = res.data?.data || []
    if (savedVehicles.value.length > 0 && !plateNumber.value) {
      applySavedVehicle(savedVehicles.value[0].id)
    }
  } catch {
    // Non-blocking if user has no saved vehicles
  }
}

async function loadFacility() {
  loading.value = true
  try {
    const localFacility = dhakaFacilities.find(
      (item) => String(item.id) === String(route.params.facilityId)
    )
    if (localFacility) {
      facility.value = localFacility
    }

    if (route.query.facility) {
      try {
        facility.value = JSON.parse(route.query.facility)
      } catch {
        // Ignore invalid query JSON
      }
    }

    const res = await api.get(`/api/v1/facilities/${route.params.facilityId}`)
    const apiData = res.data?.data || res.data
    if (apiData && apiData.name) {
      facility.value = apiData
    }
  } catch {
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
      // Keep local facility fallback
    }
  } finally {
    if (displayRates.value.length > 0 && !selectedVehicleTypeId.value) {
      selectedVehicleTypeId.value = displayRates.value[0].vehicle_type_id
    }
    loading.value = false
    loadSavedVehicles()
  }
}

function validateBookingForm() {
  fieldErrors.plateNumber = ''
  fieldErrors.name = ''
  fieldErrors.phone = ''
  fieldErrors.email = ''
  let ok = true

  if (!plateNumber.value.trim() || plateNumber.value.trim().length < 4) {
    fieldErrors.plateNumber = 'Enter your vehicle license plate number (e.g. DHA-METRO-GA-11-2024).'
    ok = false
  }
  if (!customerInfo.name.trim() || customerInfo.name.trim().length < 2) {
    fieldErrors.name = 'Enter the driver name.'
    ok = false
  }
  const cleanPhone = customerInfo.phone.replace(/[\s\-()]/g, '')
  if (!cleanPhone || !/^(\+?880|0)?1[3-9]\d{8}$/.test(cleanPhone)) {
    fieldErrors.phone = 'Enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).'
    ok = false
  }
  if (customerInfo.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerInfo.email.trim())) {
    fieldErrors.email = 'Enter a valid email address.'
    ok = false
  }
  return ok
}

async function handleContinue() {
  errorMsg.value = ''
  if (!validateBookingForm()) return

  isSubmitting.value = true
  try {
    const payload = {
      parking_facility_id: facility.value?.id || Number(route.params.facilityId) || 1,
      parking_facility_name: facility.value?.name || '',
      vehicle_type_id: selectedRate.value?.vehicle_type_id || 1,
      vehicle_type_slug: selectedRate.value?.vehicle_type?.slug || '',
      vehicle_plate_number: plateNumber.value.trim().toUpperCase(),
      customer_name: customerInfo.name.trim(),
      customer_phone: customerInfo.phone.trim(),
      customer_email: customerInfo.email.trim() || undefined,
      planned_start_at: `${parkingDate.value} ${parkingTime.value}:00`,
      duration_minutes: Number(durationHours.value) * 60,
    }

    const bookingRes = await bookingService.createBooking(payload)
    const newBooking = bookingRes.data?.data || bookingRes.data || bookingRes
    const refQuery = newBooking.booking_reference ? `?ref=${encodeURIComponent(newBooking.booking_reference)}` : ''
    router.push(`/booking/${newBooking.id}/review${refQuery}`)
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Unable to reserve slot right now. Please check your details and try again.'
  } finally {
    isSubmitting.value = false
  }
}

onMounted(loadFacility)
</script>

<template>
  <main class="bk-page">
    <div class="bk-wrap">
      <CheckoutProgress :current-step="1" />

      <header class="bk-head">
        <div>
          <span class="bk-eyebrow">STEP 01 · RESERVATION DETAILS</span>
          <h1>Reserve Your Parking Space</h1>
          <p>Select your vehicle category, arrival schedule, and driver contact details.</p>
        </div>
      </header>

      <div v-if="loading" class="bk-loading">
        <div class="bk-spinner"></div>
        <p>Loading facility rates and availability…</p>
      </div>

      <div v-else class="bk-grid">
        <!-- LEFT COLUMN -->
        <section class="bk-main">
          <!-- Facility Strip -->
          <div class="bk-card bk-facility-strip">
            <div class="bk-facility-avatar">P</div>
            <div class="bk-facility-meta">
              <div class="bk-facility-title-row">
                <h2>{{ facility?.name || 'Selected Parking Facility' }}</h2>
                <span class="bk-pill bk-pill--teal">Registered Facility</span>
              </div>
              <p>{{ facility?.address_text || facility?.location?.name || 'Dhaka, Bangladesh' }}</p>
            </div>
          </div>

          <!-- 1. Vehicle Selection -->
          <div class="bk-card">
            <div class="bk-card-head">
              <h3>1. Vehicle Type &amp; License Plate</h3>
              <p>Rates are set by this facility per supported vehicle category.</p>
            </div>

            <!-- Saved Vehicle Quick Selector -->
            <div v-if="savedVehicles.length > 0" class="bk-saved-bar">
              <label for="savedVehicleSelect">Saved Vehicle</label>
              <select
                id="savedVehicleSelect"
                :value="selectedSavedVehicleId"
                class="bk-input"
                @change="applySavedVehicle($event.target.value)"
              >
                <option value="">Enter another vehicle manually</option>
                <option v-for="sv in savedVehicles" :key="sv.id" :value="String(sv.id)">
                  {{ sv.plate_number }} — {{ sv.vehicle_type?.name || 'Vehicle' }}
                </option>
              </select>
            </div>

            <div class="bk-rate-grid">
              <button
                v-for="rate in displayRates"
                :key="rate.vehicle_type_id"
                type="button"
                class="bk-rate-card"
                :class="{ 'is-active': selectedVehicleTypeId === rate.vehicle_type_id }"
                @click="selectedVehicleTypeId = rate.vehicle_type_id"
              >
                <div class="bk-rate-top">
                  <strong>{{ rate.vehicle_type?.name }}</strong>
                  <span v-if="selectedVehicleTypeId === rate.vehicle_type_id" class="bk-check">✓</span>
                </div>
                <span class="bk-rate-price">৳{{ Number(rate.rate_amount) }}<small>/{{ rate.rate_unit || 'hr' }}</small></span>
              </button>
            </div>

            <div class="bk-fields-2col">
              <div class="bk-field">
                <label for="plateNumber">License Plate Number <span>*</span></label>
                <input
                  id="plateNumber"
                  v-model="plateNumber"
                  type="text"
                  placeholder="e.g. DHA-11-2024"
                  class="bk-input bk-mono bk-upper"
                  :class="{ 'has-error': fieldErrors.plateNumber }"
                  @input="fieldErrors.plateNumber = ''"
                />
                <small v-if="fieldErrors.plateNumber" class="bk-err">{{ fieldErrors.plateNumber }}</small>
              </div>

              <div class="bk-field">
                <label for="vehicleModel">Vehicle Model (Optional)</label>
                <input
                  id="vehicleModel"
                  v-model="vehicleModel"
                  type="text"
                  placeholder="e.g. Toyota Premio / Yamaha FZ"
                  class="bk-input"
                />
              </div>
            </div>
          </div>

          <!-- 2. Schedule -->
          <div class="bk-card">
            <div class="bk-card-head">
              <h3>2. Arrival Date &amp; Duration</h3>
              <p>Your slot is held upon reservation. Expected exit updates automatically.</p>
            </div>

            <div class="bk-fields-3col">
              <div class="bk-field">
                <label for="parkingDate">Parking Date <span>*</span></label>
                <input id="parkingDate" v-model="parkingDate" type="date" class="bk-input" />
              </div>

              <div class="bk-field">
                <label for="parkingTime">Entry Time <span>*</span></label>
                <input id="parkingTime" v-model="parkingTime" type="time" class="bk-input" />
              </div>

              <div class="bk-field">
                <label for="duration">Duration <span>*</span></label>
                <select id="duration" v-model="durationHours" class="bk-input">
                  <option v-for="opt in durationOptions" :key="opt.hours" :value="opt.hours">
                    {{ opt.label }}
                  </option>
                </select>
              </div>
            </div>

            <div class="bk-exit-strip">
              <span>Expected Exit Time</span>
              <strong>{{ expectedExitTime }} ({{ durationHours }} {{ durationHours === 1 ? 'Hour' : 'Hours' }})</strong>
            </div>
          </div>

          <!-- 3. Driver Contact -->
          <div class="bk-card">
            <div class="bk-card-head">
              <h3>3. Driver Contact Information</h3>
              <p>Used for booking confirmation, invoice, and gate entry verification.</p>
            </div>

            <div class="bk-fields-3col">
              <div class="bk-field">
                <label for="fullName">Driver Name <span>*</span></label>
                <input
                  id="fullName"
                  v-model="customerInfo.name"
                  type="text"
                  placeholder="Your full name"
                  class="bk-input"
                  :class="{ 'has-error': fieldErrors.name }"
                  @input="fieldErrors.name = ''"
                />
                <small v-if="fieldErrors.name" class="bk-err">{{ fieldErrors.name }}</small>
              </div>

              <div class="bk-field">
                <label for="phoneNo">Mobile Number <span>*</span></label>
                <input
                  id="phoneNo"
                  v-model="customerInfo.phone"
                  type="tel"
                  placeholder="01712345678"
                  class="bk-input bk-mono"
                  :class="{ 'has-error': fieldErrors.phone }"
                  @input="fieldErrors.phone = ''"
                />
                <small v-if="fieldErrors.phone" class="bk-err">{{ fieldErrors.phone }}</small>
              </div>

              <div class="bk-field">
                <label for="emailAddr">Email (Optional)</label>
                <input
                  id="emailAddr"
                  v-model="customerInfo.email"
                  type="email"
                  placeholder="you@example.com"
                  class="bk-input"
                  :class="{ 'has-error': fieldErrors.email }"
                  @input="fieldErrors.email = ''"
                />
                <small v-if="fieldErrors.email" class="bk-err">{{ fieldErrors.email }}</small>
              </div>
            </div>
          </div>

          <div v-if="errorMsg" class="bk-error-banner" role="alert">
            {{ errorMsg }}
          </div>
        </section>

        <!-- RIGHT COLUMN: STICKY SUMMARY -->
        <aside class="bk-side">
          <div class="bk-card bk-summary">
            <h3>Booking Summary</h3>
            <p class="bk-summary-sub">{{ facility?.name || 'Selected Facility' }}</p>

            <dl class="bk-kv">
              <div>
                <dt>Vehicle</dt>
                <dd>{{ selectedRate?.vehicle_type?.name || 'Vehicle' }}</dd>
              </div>
              <div v-if="plateNumber.trim()">
                <dt>License Plate</dt>
                <dd class="bk-mono">{{ plateNumber.trim().toUpperCase() }}</dd>
              </div>
              <div>
                <dt>Hourly Rate</dt>
                <dd class="bk-mono">৳{{ Number(selectedRate?.rate_amount || 0) }} / hr</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{{ durationHours }} {{ durationHours === 1 ? 'Hour' : 'Hours' }}</dd>
              </div>
              <div>
                <dt>Service Fee</dt>
                <dd class="bk-mono">৳0</dd>
              </div>
            </dl>

            <div class="bk-total-row">
              <span>Estimated Total</span>
              <strong class="bk-mono">৳{{ parkingCharge.toLocaleString() }}</strong>
            </div>

            <button
              type="button"
              class="bk-primary-btn"
              :disabled="isSubmitting"
              @click="handleContinue"
            >
              <span>{{ isSubmitting ? 'Reserving Slot…' : 'Continue to Review' }}</span>
              <svg v-if="!isSubmitting" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>

            <p class="bk-note">Slot is temporarily held for 15 minutes while you review and complete payment.</p>
          </div>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.bk-page {
  min-height: 100vh;
  padding: 28px 20px 72px;
  color: var(--color-text, #0f1f1b);
}

.bk-wrap {
  max-width: 1120px;
  margin: 0 auto;
}

.bk-head {
  margin-bottom: 22px;
}

.bk-eyebrow {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: var(--color-primary, #0e7a66);
  margin-bottom: 6px;
}

.bk-head h1 {
  margin: 0 0 6px;
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.02em;
}

.bk-head p {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-muted, #5b6b66);
}

.bk-loading {
  padding: 72px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  color: var(--color-text-muted, #5b6b66);
}

.bk-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid var(--color-border, #e3ebe8);
  border-top-color: var(--color-primary, #0e7a66);
  border-radius: 50%;
  animation: bkspin 0.8s linear infinite;
}

@keyframes bkspin {
  to { transform: rotate(360deg); }
}

.bk-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 350px;
  gap: 20px;
  align-items: start;
}

.bk-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.bk-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: var(--card-radius);
  padding: 20px;
  box-shadow: var(--card-shadow);
  border-block-start: 3px solid var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.bk-facility-strip {
  display: flex;
  align-items: center;
  gap: 16px;
  background: linear-gradient(135deg, #0a4d42, #063b33);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.12);
}

.bk-facility-avatar {
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  border-radius: 12px;
  border: 1.5px solid rgba(255, 255, 255, 0.45);
  background: rgba(255, 255, 255, 0.08);
  display: grid;
  place-items: center;
  font-size: 24px;
  font-weight: 800;
}

.bk-facility-meta {
  min-width: 0;
}

.bk-facility-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.bk-facility-title-row h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 750;
  color: #ffffff;
}

.bk-facility-meta p {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.bk-pill--teal {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(123, 232, 196, 0.18);
  color: #7be8c4;
}

.bk-card-head {
  margin-bottom: 16px;
}

.bk-card-head h3 {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 750;
}

.bk-card-head p {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}

.bk-saved-bar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--color-surface-subtle, #f0faf6);
  border: 1px solid var(--color-border, #e3ebe8);
}

.bk-saved-bar label {
  font-size: 12px;
  font-weight: 700;
  color: var(--color-primary, #0e7a66);
}

.bk-rate-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.bk-rate-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  padding: 13px 14px;
  border: 1.5px solid var(--color-border, #e3ebe8);
  border-radius: 12px;
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f1f1b);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.bk-rate-card:hover {
  border-color: var(--color-primary, #0e7a66);
}

.bk-rate-card.is-active {
  border-color: var(--color-primary, #0e7a66);
  background: var(--color-surface-subtle, #f0faf6);
  box-shadow: 0 0 0 1px var(--color-primary, #0e7a66);
}

.bk-rate-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.bk-rate-top strong {
  font-size: 13.5px;
}

.bk-check {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--color-primary, #0e7a66);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 800;
}

[data-theme='dark'] .bk-check {
  color: #063b33;
}

.bk-rate-price {
  font-size: 20px;
  font-weight: 800;
  color: var(--color-primary, #0e7a66);
  font-variant-numeric: tabular-nums;
}

.bk-rate-price small {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-muted, #5b6b66);
}

.bk-fields-2col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.bk-fields-3col {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.bk-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.bk-field label {
  font-size: 12.5px;
  font-weight: 650;
  color: var(--color-text, #0f1f1b);
}

.bk-field label span {
  color: #dc2626;
}

.bk-input {
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: 10px;
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f1f1b);
  font-size: 14px;
  box-sizing: border-box;
}

.bk-input:focus {
  outline: none;
  border-color: var(--color-primary, #0e7a66);
  box-shadow: 0 0 0 3px rgba(14, 122, 102, 0.15);
}

.bk-input.has-error {
  border-color: #dc2626;
}

.bk-err {
  font-size: 11.5px;
  color: #dc2626;
}

.bk-mono {
  font-variant-numeric: tabular-nums;
}

.bk-upper {
  text-transform: uppercase;
}

.bk-exit-strip {
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--color-surface-subtle, #f0faf6);
  border: 1px solid var(--color-border, #e3ebe8);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}

.bk-exit-strip span {
  color: var(--color-text-muted, #5b6b66);
}

.bk-error-banner {
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.3);
  color: #dc2626;
  font-size: 13.5px;
  font-weight: 600;
}

.bk-summary {
  position: sticky;
  top: 96px;
}

.bk-summary h3 {
  margin: 0 0 4px;
  font-size: 17px;
  font-weight: 800;
}

.bk-summary-sub {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}

.bk-kv {
  margin: 0;
  display: grid;
  gap: 10px;
}

.bk-kv > div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
}

.bk-kv dt {
  color: var(--color-text-muted, #5b6b66);
}

.bk-kv dd {
  margin: 0;
  font-weight: 650;
  text-align: right;
}

.bk-total-row {
  margin: 16px 0;
  padding-top: 14px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.bk-total-row span {
  font-size: 14.5px;
  font-weight: 750;
}

.bk-total-row strong {
  font-size: 26px;
  font-weight: 800;
  color: var(--color-primary, #0e7a66);
}

.bk-primary-btn {
  width: 100%;
  height: 46px;
  border: 0;
  border-radius: 12px;
  background: var(--color-primary, #0e7a66);
  color: #ffffff;
  font-size: 14.5px;
  font-weight: 750;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: filter 0.15s ease;
}

[data-theme='dark'] .bk-primary-btn {
  color: #063b33;
}

.bk-primary-btn:hover:not(:disabled) {
  filter: brightness(1.06);
}

.bk-primary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.bk-note {
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--color-text-muted, #5b6b66);
}

@media (max-width: 960px) {
  .bk-grid {
    grid-template-columns: 1fr;
  }
  .bk-summary {
    position: static;
  }
}

@media (max-width: 640px) {
  .bk-fields-2col,
  .bk-fields-3col {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 960px) {
  .bk-page { padding: 18px clamp(12px, 4vw, 24px) 48px; }
  .bk-wrap { width: 100%; min-width: 0; }
  .bk-wrap :is(section, article, form, fieldset, aside) { min-width: 0; }
  .bk-wrap :is(input, select, textarea, button) { max-width: 100%; }
  .bk-wrap :is(h1, h2, h3, p, strong) { overflow-wrap: anywhere; }
}
@media (max-width: 600px) {
  .bk-card { padding: 18px 16px; border-radius: 18px; }
  .bk-wrap :is(.booking-summary-card, .summary-card) { position: static; width: 100%; }
}
</style>
