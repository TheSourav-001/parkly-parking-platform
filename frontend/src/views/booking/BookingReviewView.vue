<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookingService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'

const route = useRoute()
const router = useRouter()

const booking = ref(null)
const loading = ref(true)
const errorMsg = ref('')

async function loadBooking() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await bookingService.getBooking(route.params.bookingId)
    booking.value = res.data?.data || res.data
  } catch (err) {
    console.error('Error loading booking:', err)
    errorMsg.value = 'Failed to load booking details from server.'
  } finally {
    loading.value = false
  }
}

function proceedToPayment() {
  router.push(`/booking/${booking.value?.id || route.params.bookingId}/payment`)
}

function editBooking() {
  const facilityId = booking.value?.parking_facility_id || booking.value?.parking_facility?.id || 1
  router.push(`/booking/${facilityId}`)
}

const formattedDate = computed(() => {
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

onMounted(loadBooking)
</script>

<template>
  <main class="review-view-page">
    <div class="review-view-container">
      <!-- 4-Stage Stepper Header -->
      <CheckoutProgress :current-step="2" />

      <!-- Page Headings -->
      <div class="page-title-box">
        <h1>Review Your Booking</h1>
        <p>Please check your booking details before proceeding to payment.</p>
      </div>

      <div v-if="loading" class="checkout-loading">
        <div class="spinner"></div>
        <p>Loading your booking summary...</p>
      </div>

      <div v-else-if="errorMsg" class="error-banner">
        {{ errorMsg }}
      </div>

      <div v-else-if="booking" class="two-column-layout">
        <!-- LEFT COLUMN: Booking Information & Policy -->
        <section class="review-col">
          <!-- 1. Booking Information Card -->
          <div class="card-panel">
            <div class="card-panel-header">
              <h2>Booking Information</h2>
              <button type="button" class="btn-edit-link" @click="editBooking">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"/>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
                Edit
              </button>
            </div>

            <!-- Facility Mini Card -->
            <div class="facility-summary-row">
              <div class="facility-thumb">
                <img src="/images/vehicles/car-960.webp" alt="Facility Photo" class="thumb-img" />
              </div>
              <div class="facility-info">
                <h3>{{ booking.parking_facility?.name || booking.parkingFacility?.name || 'Smart Parking Zone' }}</h3>
                <p>{{ booking.parking_facility?.address_text || booking.parkingFacility?.address_text || booking.parking_facility?.location?.name || 'Dhaka, Bangladesh' }}</p>
              </div>
            </div>

            <!-- Details List Table -->
            <div class="details-table">
              <div class="detail-row">
                <div class="detail-label-col">
                  <svg class="detail-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="6" width="20" height="10" rx="3"></rect>
                    <circle cx="7" cy="16" r="2"></circle>
                    <circle cx="17" cy="16" r="2"></circle>
                  </svg>
                  <span>Vehicle</span>
                </div>
                <div class="detail-val-col">
                  <strong>{{ booking.vehicle_type?.name || booking.vehicleType?.name || 'Car / Sedan' }} ({{ booking.vehicle_plate_number || 'DHA-11-2024' }})</strong>
                </div>
              </div>

              <div class="detail-row">
                <div class="detail-label-col">
                  <svg class="detail-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  <span>Parking Date</span>
                </div>
                <div class="detail-val-col">
                  <strong>{{ formattedDate }}</strong>
                </div>
              </div>

              <div class="detail-row">
                <div class="detail-label-col">
                  <svg class="detail-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                  <span>Entry Time</span>
                </div>
                <div class="detail-val-col">
                  <strong>{{ formattedStartTime }}</strong>
                </div>
              </div>

              <div class="detail-row">
                <div class="detail-label-col">
                  <svg class="detail-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                  <span>Expected Exit</span>
                </div>
                <div class="detail-val-col">
                  <strong>{{ formattedEndTime }}</strong>
                </div>
              </div>

              <div class="detail-row">
                <div class="detail-label-col">
                  <svg class="detail-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 14 10"></polyline>
                  </svg>
                  <span>Duration</span>
                </div>
                <div class="detail-val-col">
                  <strong>{{ durationHours }} Hours</strong>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. Booking Policy Box -->
          <div class="policy-card">
            <div class="policy-header">
              <span class="info-circle-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="16" x2="12" y2="12"/>
                  <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
              </span>
              <h3>Booking Policy</h3>
            </div>
            <ul class="policy-list">
              <li>You can cancel your booking up to 1 hour before the entry time.</li>
              <li>Refund (if applicable) will be processed to your original payment method.</li>
              <li>Please present your digital parking pass (QR) at the entry gate.</li>
            </ul>
          </div>
        </section>

        <!-- RIGHT COLUMN: Price Breakdown -->
        <aside class="price-breakdown-col">
          <div class="sticky-sidebar card-panel">
            <h3 class="breakdown-title">Price Breakdown</h3>

            <div class="price-items-list">
              <div class="price-row">
                <span class="price-label">Parking Charge (৳{{ Number(booking.unit_rate) }} × {{ durationHours }} Hours)</span>
                <span class="price-value font-mono">৳{{ Number(booking.base_amount).toLocaleString() }}</span>
              </div>

              <div class="price-row">
                <span class="price-label">Service Fee</span>
                <span class="price-value font-mono">৳0</span>
              </div>

              <div class="price-divider"></div>

              <div class="price-row total-highlight">
                <span class="total-label">Total Payable</span>
                <span class="total-amount font-mono">৳{{ Number(booking.total_amount).toLocaleString() }}</span>
              </div>
            </div>

            <!-- Proceed to Payment Action -->
            <button
              type="button"
              class="btn-proceed-payment"
              @click="proceedToPayment"
            >
              <span>Proceed to Payment</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>

            <!-- Security Trust Note -->
            <div class="security-guarantee">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <span>Your payment is secured and encrypted.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.review-view-page {
  min-height: 100vh;
  background-color: #f7fafc;
  padding: 32px 24px 64px;
  color: #1e293b;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

.review-view-container {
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

.card-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f1f5f9;
}

.card-panel-header h2 {
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.btn-edit-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f0fdf4;
  color: #16a34a;
  border: 1px solid #bbf7d0;
  border-radius: 6px;
  padding: 5px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-edit-link:hover {
  background: #dcfce7;
  color: #15803d;
}

/* Facility Summary */
.facility-summary-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  padding: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.facility-thumb {
  width: 72px;
  height: 48px;
  border-radius: 6px;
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
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.facility-info p {
  font-size: 13px;
  color: #64748b;
  margin: 0;
}

/* Details Table */
.details-table {
  display: flex;
  flex-direction: column;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 13px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 14px;
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-label-col {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #64748b;
}

.detail-icon {
  color: #94a3b8;
}

.detail-val-col {
  color: #0f172a;
  text-align: right;
}

/* Policy Box */
.policy-card {
  margin-top: 20px;
  background: #f0fdfa;
  border: 1px solid #ccfbf1;
  border-radius: 12px;
  padding: 20px 24px;
}

.policy-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.info-circle-icon {
  font-size: 16px;
}

.policy-header h3 {
  font-size: 15px;
  font-weight: 700;
  color: #0f766e;
  margin: 0;
}

.policy-list {
  margin: 0;
  padding-left: 20px;
  color: #334155;
  font-size: 13.5px;
  line-height: 1.6;
}

.policy-list li {
  margin-bottom: 4px;
}

.policy-list li:last-child {
  margin-bottom: 0;
}

/* Right Column: Price Breakdown */
.breakdown-title {
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 18px 0;
}

.price-items-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 22px;
}

.price-row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #475569;
}

.price-value {
  color: #0f172a;
  font-weight: 600;
}

.price-divider {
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

.btn-proceed-payment {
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

.btn-proceed-payment:hover {
  background: #0f766e;
  box-shadow: 0 4px 8px rgba(13, 148, 136, 0.3);
}

.security-guarantee {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
  margin-top: 18px;
}

.security-guarantee svg {
  color: #0d9488;
}

.error-banner {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  padding: 14px 18px;
  border-radius: 8px;
  margin-bottom: 20px;
}

/* Dark mode adjustments */
:global([data-theme='dark']) .review-view-page {
  background-color: #0b1120;
  color: #f1f5f9;
}

:global([data-theme='dark']) .card-panel {
  background-color: #1e293b;
  border-color: #334155;
}

:global([data-theme='dark']) .page-title-box h1,
:global([data-theme='dark']) .card-panel-header h2,
:global([data-theme='dark']) .breakdown-title,
:global([data-theme='dark']) .facility-info h3,
:global([data-theme='dark']) .detail-val-col,
:global([data-theme='dark']) .price-value,
:global([data-theme='dark']) .total-label {
  color: #f8fafc;
}

:global([data-theme='dark']) .facility-summary-row {
  background-color: #0f172a;
  border-color: #334155;
}

:global([data-theme='dark']) .policy-card {
  background-color: rgba(13, 148, 136, 0.1);
  border-color: rgba(13, 148, 136, 0.25);
}

:global([data-theme='dark']) .policy-list {
  color: #cbd5e1;
}
</style>
