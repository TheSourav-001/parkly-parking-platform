<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookingService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'
import InvoiceModal from '../../components/booking/InvoiceModal.vue'

const route = useRoute()
const router = useRouter()

const booking = ref(null)
const passData = ref(null)
const loading = ref(true)
const showInvoice = ref(false)
const copied = ref(false)

async function loadConfirmation() {
  loading.value = true
  try {
    const refCode = String(route.query.ref || '')
    const res = await bookingService.getBooking(route.params.bookingId, refCode)
    booking.value = res.data?.data || res.data || res

    try {
      const passRes = await bookingService.getDigitalPass(route.params.bookingId, refCode || booking.value?.booking_reference || '')
      passData.value = passRes.data?.data || passRes.data || passRes
    } catch (e) {
      // Non-blocking pass fallback
    }
  } catch (err) {
    console.error('Failed to load confirmed booking:', err)
  } finally {
    loading.value = false
  }
}

function copyReference() {
  const refText = booking.value?.booking_reference || ''
  if (refText) {
    navigator.clipboard?.writeText(refText)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
}

const formattedStartDate = computed(() => {
  if (!booking.value?.planned_start_at) return ''
  const d = new Date(booking.value.planned_start_at)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
})

const formattedStartTime = computed(() => {
  if (!booking.value?.planned_start_at) return ''
  const d = new Date(booking.value.planned_start_at)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
})

const formattedEndTime = computed(() => {
  if (!booking.value?.planned_end_at) return ''
  const d = new Date(booking.value.planned_end_at)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
})

const durationHours = computed(() => {
  if (!booking.value?.duration_minutes) return 1
  return Math.ceil(Number(booking.value.duration_minutes) / 60)
})

function addToCalendar() {
  const title = `Parkly Reservation - ${booking.value?.parking_facility?.name || booking.value?.parkingFacility?.name || 'Parking'}`
  const details = `Booking Ref: ${booking.value?.booking_reference}\nVehicle: ${booking.value?.vehicle_plate_number}\nFacility: ${booking.value?.parking_facility?.name}`
  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(details)}`
  window.open(url, '_blank')
}

function goHome() {
  router.push('/')
}

function goBookings() {
  router.push({ path: '/profile', query: { tab: 'activity' } })
}

onMounted(loadConfirmation)
</script>

<template>
  <main class="success-view-page">
    <div class="success-view-container">
      <!-- 4-Stage Stepper Header -->
      <CheckoutProgress :current-step="4" />

      <div v-if="loading" class="checkout-loading">
        <div class="spinner"></div>
        <p>Confirming your reservation...</p>
      </div>

      <div v-else-if="booking">
        <!-- Success Banner Header -->
        <div class="success-header-center">
          <div class="check-circle-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <h1>Booking Confirmed!</h1>
          <p>Your parking reservation has been successfully completed.</p>
        </div>

        <!-- 3-Column / Grid Layout matching Screen 4 -->
        <div class="confirmation-grid">
          <!-- 1. Left Card: Booking Details List -->
          <div class="card-panel booking-details-panel">
            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>Booking Reference</span>
              </div>
              <div class="line-val ref-col">
                <span class="font-mono font-bold">{{ booking.booking_reference }}</span>
                <button type="button" class="btn-copy-ref" @click="copyReference" :title="copied ? 'Copied!' : 'Copy Reference'">
                  <svg v-if="!copied" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                  <span v-else class="copied-indicator">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </span>
                </button>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                </svg>
                <span>Facility</span>
              </div>
              <div class="line-val">
                <strong>{{ booking.parking_facility?.name || booking.parkingFacility?.name || 'Smart Parking Zone' }}</strong>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>Location</span>
              </div>
              <div class="line-val">
                <span>{{ booking.parking_facility?.address_text || booking.parkingFacility?.address_text || booking.parking_facility?.location?.name || 'Dhaka, Bangladesh' }}</span>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="2" y="6" width="20" height="10" rx="3"></rect>
                  <circle cx="7" cy="16" r="2"></circle>
                  <circle cx="17" cy="16" r="2"></circle>
                </svg>
                <span>Vehicle</span>
              </div>
              <div class="line-val">
                <strong>{{ booking.vehicle_type?.name || booking.vehicleType?.name || 'Car / Sedan' }} ({{ booking.vehicle_plate_number || 'DHA-11-2024' }})</strong>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>Entry Time</span>
              </div>
              <div class="line-val">
                <span>{{ formattedStartDate }}, {{ formattedStartTime }}</span>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>Expected Exit</span>
              </div>
              <div class="line-val">
                <span>{{ formattedStartDate }}, {{ formattedEndTime }}</span>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 14 10"></polyline>
                </svg>
                <span>Duration</span>
              </div>
              <div class="line-val">
                <span>{{ durationHours }} Hours</span>
              </div>
            </div>

            <div class="detail-line">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M12 6v12M8 10h8"></path>
                </svg>
                <span>Amount Paid</span>
              </div>
              <div class="line-val">
                <strong class="paid-amount-teal font-mono">৳{{ Number(booking.total_amount).toLocaleString() }}</strong>
              </div>
            </div>

            <div class="detail-line last">
              <div class="line-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>Payment Status</span>
              </div>
              <div class="line-val">
                <span v-if="booking.payment_status === 'paid'" class="paid-tag-green">Paid</span>
                <span v-else class="pending-tag-amber">Pending Payment</span>
              </div>
            </div>
          </div>

          <!-- 2. Middle Card: Digital Parking Pass -->
          <div class="digital-pass-card">
            <div class="pass-card-header">
              <div class="pass-brand-title">
                <span class="pass-p-logo">P</span>
                <span>Parkly</span>
              </div>
              <span class="pass-sub-title">Digital Parking Pass</span>
            </div>

            <div class="pass-card-body">
              <!-- High-res dynamic QR code box -->
              <div class="qr-code-box">
                <img
                  :src="`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(booking.booking_reference || 'PARKLY-PASS')}&color=0f172a`"
                  alt="Parking QR Gate Pass"
                  class="qr-img"
                />
              </div>

              <!-- Pass Reference & Vehicle info -->
              <div class="pass-meta-info">
                <strong class="pass-ref-no font-mono">{{ booking.booking_reference }}</strong>
                <p class="pass-car-line">{{ booking.vehicle_type?.name || booking.vehicleType?.name || 'Car / Sedan' }}</p>
                <p class="pass-date-line">{{ formattedStartDate }}</p>
                <p class="pass-time-line">{{ formattedStartTime }} – {{ formattedEndTime }}</p>
                <p class="pass-facility-line">{{ booking.parking_facility?.name || booking.parkingFacility?.name }}</p>
              </div>
            </div>
          </div>

          <!-- 3. Right Column: Action Buttons Stack -->
          <div class="actions-stack-col">
            <!-- Complete Payment (if still pending) -->
            <button
              v-if="booking.payment_status !== 'paid'"
              type="button"
              class="btn-action-primary"
              @click="router.push(`/booking/${booking.id}/payment`)"
            >
              <span>Complete Payment Now &rarr;</span>
            </button>

            <!-- Download Invoice (Primary Teal) -->
            <button
              v-else
              type="button"
              class="btn-action-primary"
              @click="showInvoice = true"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              <span>Download Invoice</span>
            </button>

            <!-- View Digital Pass -->
            <button
              type="button"
              class="btn-action-outline"
              @click="showInvoice = true"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
              <span>View Digital Pass</span>
            </button>

            <!-- View My Bookings -->
            <button
              type="button"
              class="btn-action-outline"
              @click="goBookings"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span>View My Bookings</span>
            </button>

            <!-- Add to Calendar -->
            <button
              type="button"
              class="btn-action-outline"
              @click="addToCalendar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
                <path d="M12 14v4M10 16h4"></path>
              </svg>
              <span>Add to Calendar</span>
            </button>

            <!-- Back to Home -->
            <button
              type="button"
              class="btn-action-outline"
              @click="goHome"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Daraz/Commercial Printable Tax Invoice Modal -->
    <InvoiceModal
      :show="showInvoice"
      :booking="booking"
      @close="showInvoice = false"
    />
  </main>
</template>

<style scoped>
.success-view-page {
  min-height: 100vh;
  background: transparent;
  padding: 28px 20px 72px;
  color: var(--color-text, #0f1f1b);
}

.success-view-container {
  max-width: 1120px;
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

/* Success Center Header */
.success-header-center {
  text-align: center;
  margin-bottom: 32px;
}

.check-circle-icon {
  width: 56px;
  height: 56px;
  background: #10b981;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.success-header-center h1 {
  font-size: 26px;
  font-weight: 800;
  color: #0f172a;
  margin: 0 0 6px 0;
}

.success-header-center p {
  font-size: 14px;
  color: #64748b;
  margin: 0;
}

/* 3-Column / Grid Layout */
.confirmation-grid {
  display: grid;
  grid-template-columns: 1.3fr 1fr 1fr;
  gap: 24px;
  align-items: start;
}

@media (max-width: 950px) {
  .confirmation-grid {
    grid-template-columns: 1fr;
  }
}

/* 1. Left Card: Booking Details */
.card-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.booking-details-panel {
  display: flex;
  flex-direction: column;
}

.detail-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 13.5px;
}

.detail-line.last {
  border-bottom: none;
}

.line-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #64748b;
}

.line-val {
  color: #0f172a;
  text-align: right;
}

.ref-col {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-copy-ref {
  background: none;
  border: none;
  cursor: pointer;
  color: #94a3b8;
  padding: 2px;
  display: flex;
  align-items: center;
  transition: color 0.15s;
}

.btn-copy-ref:hover {
  color: #0d9488;
}

.copied-indicator {
  color: #10b981;
  font-weight: bold;
}

.paid-amount-teal {
  color: #0d9488;
  font-size: 16px;
  font-weight: 800;
}

.paid-tag-green {
  background: #f0fdf4;
  color: #16a34a;
  font-weight: 700;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.pending-tag-amber {
  background: #fffbeb;
  color: #d97706;
  font-weight: 700;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

/* 2. Middle Card: Digital Parking Pass */
.digital-pass-card {
  background: #ffffff;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
  border: 1px solid #e2e8f0;
}

.pass-card-header {
  background: #0d9488;
  color: #ffffff;
  padding: 16px 20px;
  text-align: center;
}

.pass-brand-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.3px;
}

.pass-p-logo {
  background: #ffffff;
  color: #0d9488;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 900;
}

.pass-sub-title {
  font-size: 12px;
  opacity: 0.9;
  display: block;
  margin-top: 2px;
}

.pass-card-body {
  padding: 24px 20px;
  text-align: center;
}

.qr-code-box {
  width: 160px;
  height: 160px;
  margin: 0 auto 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.pass-meta-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.pass-ref-no {
  font-size: 14px;
  color: #0f172a;
}

.pass-car-line,
.pass-date-line,
.pass-time-line,
.pass-facility-line {
  margin: 0;
  font-size: 12px;
  color: #64748b;
}

/* 3. Right Column: Actions Stack */
.actions-stack-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn-action-primary {
  width: 100%;
  background: #0d9488;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 12px 18px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(13, 148, 136, 0.2);
}

.btn-action-primary:hover {
  background: #0f766e;
}

.btn-action-outline {
  width: 100%;
  background: #ffffff;
  color: #334155;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 18px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.btn-action-outline:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
  color: #0f172a;
}

/* Dark mode adjustments */
[data-theme='dark'] .success-view-page {
  background-color: #0b1120;
  color: #f1f5f9;
}

[data-theme='dark'] .card-panel,
[data-theme='dark'] .digital-pass-card,
[data-theme='dark'] .btn-action-outline {
  background-color: #1e293b;
  border-color: #334155;
  color: #f8fafc;
}

[data-theme='dark'] .success-header-center h1,
[data-theme='dark'] .line-val,
[data-theme='dark'] .pass-ref-no {
  color: #f8fafc;
}

[data-theme='dark'] .btn-action-outline:hover {
  background-color: #334155;
  color: #ffffff;
}
</style>
