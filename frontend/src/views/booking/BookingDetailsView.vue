<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import api from '../../services/api'
import { bookingService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'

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

// Compute rates from the loaded facility
const displayRates = computed(() => {
  if (vehicleRates.value.length > 0) {
    const seen = new Set()
    const unique = []
    for (const r of vehicleRates.value) {
      const vId = r.vehicle_type_id || r.vehicle_type?.id || r.id
      if (!seen.has(vId)) {
        seen.add(vId)
        unique.push({
          id: r.id,
          vehicle_type_id: vId,
          vehicle_type: r.vehicle_type || { name: 'Vehicle', icon: 'car' },
          rate_amount: Number(r.rate_amount) || 50,
          rate_unit: r.rate_unit || 'hour',
        })
      }
    }
    return unique
  }
  return [
    { id: 1, vehicle_type_id: 1, vehicle_type: { name: 'Car / Sedan', icon: 'car' }, rate_amount: 50 },
    { id: 2, vehicle_type_id: 2, vehicle_type: { name: 'SUV / 4x4', icon: 'suv' }, rate_amount: 70 },
    { id: 3, vehicle_type_id: 3, vehicle_type: { name: 'Motorbike', icon: 'bike' }, rate_amount: 20 },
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
    console.warn('Facility API load error, maintaining current facility state:', err)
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
      vehicle_type_id: selectedRate.value?.vehicle_type_id || 1,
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
                  ✓
                </div>
                <div class="vehicle-icon-box">
                  <span v-if="rate.vehicle_type?.icon === 'car' || rate.vehicle_type?.name?.toLowerCase().includes('car')">🚗</span>
                  <span v-else-if="rate.vehicle_type?.icon === 'suv' || rate.vehicle_type?.name?.toLowerCase().includes('suv')">🚙</span>
                  <span v-else-if="rate.vehicle_type?.icon === 'bike' || rate.vehicle_type?.name?.toLowerCase().includes('bike')">🏍️</span>
                  <span v-else>🚗</span>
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
                  <span class="icon-prefix">🚗</span>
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
                  <span class="icon-prefix">🏷️</span>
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
                  <span class="icon-prefix">🎨</span>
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
                  <span class="icon-prefix">📅</span>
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
                  <span class="icon-prefix">⏰</span>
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
                  <span class="icon-prefix">👤</span>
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
                  <span class="icon-prefix">📞</span>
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
                  <span class="icon-prefix">✉️</span>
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
                  <span class="icon-prefix">🪪</span>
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
                  <span class="icon-prefix">🆘</span>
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
                  <span class="icon-prefix">📝</span>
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
  font-size: 26px;
  margin-bottom: 6px;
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
  font-size: 14px;
  pointer-events: none;
  opacity: 0.8;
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
:global([data-theme='dark']) .booking-view-page {
  background-color: #0b1120;
  color: #f1f5f9;
}

:global([data-theme='dark']) .card-panel {
  background-color: #1e293b;
  border-color: #334155;
}

:global([data-theme='dark']) .page-title-box h1,
:global([data-theme='dark']) .panel-section-label,
:global([data-theme='dark']) .facility-info h3,
:global([data-theme='dark']) .vehicle-title,
:global([data-theme='dark']) .summary-title,
:global([data-theme='dark']) .sum-val,
:global([data-theme='dark']) .total-label {
  color: #f8fafc;
}

:global([data-theme='dark']) .styled-text-input {
  background-color: #0f172a;
  border-color: #334155;
  color: #f8fafc;
}

:global([data-theme='dark']) .vehicle-card-btn {
  background-color: #0f172a;
  border-color: #334155;
}

:global([data-theme='dark']) .vehicle-card-btn.is-selected {
  background-color: rgba(13, 148, 136, 0.15);
  border-color: #0d9488;
}

:global([data-theme='dark']) .readonly-box {
  background-color: #0f172a;
  color: #94a3b8;
}
</style>
