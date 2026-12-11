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
    const refCode = String(route.query.ref || '')
    const res = await bookingService.getBooking(route.params.bookingId, refCode)
    booking.value = res.data?.data || res.data || res
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Failed to load booking details from server.'
  } finally {
    loading.value = false
  }
}

function proceedToPayment() {
  const refCode = booking.value?.booking_reference || route.query.ref || ''
  const refQuery = refCode ? `?ref=${encodeURIComponent(refCode)}` : ''
  router.push(`/booking/${booking.value?.id || route.params.bookingId}/payment${refQuery}`)
}

function editBooking() {
  const facilityId = booking.value?.parking_facility_id || booking.value?.parking_facility?.id || 1
  router.push(`/booking/${facilityId}`)
}

const facilityInfo = computed(() => booking.value?.parking_facility || booking.value?.parkingFacility || {})
const vehicleInfo = computed(() => booking.value?.vehicle_type || booking.value?.vehicleType || {})

const formattedDate = computed(() => {
  if (!booking.value?.planned_start_at) return '—'
  return new Date(booking.value.planned_start_at).toLocaleDateString('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
})

const formattedStartTime = computed(() => {
  if (!booking.value?.planned_start_at) return '—'
  return new Date(booking.value.planned_start_at).toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
})

const formattedEndTime = computed(() => {
  if (!booking.value?.planned_end_at) return '—'
  return new Date(booking.value.planned_end_at).toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
})

const durationHours = computed(() => {
  if (!booking.value?.duration_minutes) return 1
  return Math.ceil(Number(booking.value.duration_minutes) / 60)
})

onMounted(loadBooking)
</script>

<template>
  <main class="rv-page">
    <div class="rv-wrap">
      <CheckoutProgress :current-step="2" />

      <header class="rv-head">
        <span class="rv-eyebrow">STEP 02 · VERIFY RESERVATION</span>
        <h1>Review Your Booking</h1>
        <p>Confirm your schedule, vehicle plate, and total charge before payment.</p>
      </header>

      <div v-if="loading" class="rv-loading">
        <div class="rv-spinner"></div>
        <p>Loading reservation summary…</p>
      </div>

      <div v-else-if="errorMsg" class="rv-error" role="alert">
        {{ errorMsg }}
      </div>

      <div v-else-if="booking" class="rv-grid">
        <section class="rv-main">
          <div class="rv-card">
            <div class="rv-card-top">
              <div>
                <span class="rv-ref-chip">Ref: {{ booking.booking_reference }}</span>
                <h2>{{ facilityInfo.name || 'Parking Facility' }}</h2>
                <p>{{ facilityInfo.address_text || facilityInfo.location?.name || 'Dhaka, Bangladesh' }}</p>
              </div>
              <button type="button" class="rv-edit-btn" @click="editBooking">Edit Details</button>
            </div>

            <dl class="rv-spec-grid">
              <div>
                <dt>Vehicle Category</dt>
                <dd>{{ vehicleInfo.name || 'Car / Sedan' }}</dd>
              </div>
              <div>
                <dt>License Plate</dt>
                <dd class="rv-mono">{{ booking.vehicle_plate_number || '—' }}</dd>
              </div>
              <div>
                <dt>Parking Date</dt>
                <dd>{{ formattedDate }}</dd>
              </div>
              <div>
                <dt>Stay Duration</dt>
                <dd>{{ durationHours }} {{ durationHours === 1 ? 'Hour' : 'Hours' }}</dd>
              </div>
              <div>
                <dt>Entry Window</dt>
                <dd class="rv-mono">{{ formattedStartTime }}</dd>
              </div>
              <div>
                <dt>Expected Exit</dt>
                <dd class="rv-mono">{{ formattedEndTime }}</dd>
              </div>
              <div>
                <dt>Driver Name</dt>
                <dd>{{ booking.customer_name }}</dd>
              </div>
              <div>
                <dt>Contact Phone</dt>
                <dd class="rv-mono">{{ booking.customer_phone }}</dd>
              </div>
            </dl>
          </div>

          <div class="rv-card rv-policy">
            <h3>Cancellation &amp; Entry Policy</h3>
            <ul>
              <li>Cancel up to 1 hour before entry time for a full refund to your payment method.</li>
              <li>Present your digital QR parking pass at the facility gate on arrival.</li>
              <li>Slot hold expires in 15 minutes if payment is not completed.</li>
            </ul>
          </div>
        </section>

        <aside class="rv-side">
          <div class="rv-card rv-summary">
            <h3>Price Breakdown</h3>
            <dl class="rv-kv">
              <div>
                <dt>Rate (৳{{ Number(booking.unit_rate) }} × {{ durationHours }}h)</dt>
                <dd class="rv-mono">৳{{ Number(booking.base_amount).toLocaleString() }}</dd>
              </div>
              <div>
                <dt>Platform Fee</dt>
                <dd class="rv-mono">৳0</dd>
              </div>
            </dl>

            <div class="rv-total">
              <span>Total Payable</span>
              <strong class="rv-mono">৳{{ Number(booking.total_amount).toLocaleString() }}</strong>
            </div>

            <button type="button" class="rv-primary-btn" @click="proceedToPayment">
              <span>Proceed to Payment</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.rv-page {
  min-height: 100vh;
  padding: 28px 20px 72px;
  color: var(--color-text, #0f1f1b);
}

.rv-wrap {
  max-width: 1120px;
  margin: 0 auto;
}

.rv-head {
  margin-bottom: 22px;
}

.rv-eyebrow {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: var(--color-primary, #0e7a66);
  margin-bottom: 6px;
}

.rv-head h1 {
  margin: 0 0 6px;
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
}

.rv-head p {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-loading {
  padding: 72px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid var(--color-border, #e3ebe8);
  border-top-color: var(--color-primary, #0e7a66);
  border-radius: 50%;
  animation: rvspin 0.8s linear infinite;
}

@keyframes rvspin {
  to { transform: rotate(360deg); }
}

.rv-error {
  padding: 14px 18px;
  border-radius: 12px;
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.3);
  color: #dc2626;
  font-weight: 600;
}

.rv-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 350px;
  gap: 20px;
  align-items: start;
}

.rv-main {
  display: grid;
  gap: 16px;
}

.rv-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: var(--card-radius);
  padding: 22px;
  box-shadow: var(--card-shadow);
  border-block-start: 3px solid var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.rv-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--color-border, #e3ebe8);
}

.rv-ref-chip {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 750;
  background: var(--color-surface-subtle, #f0faf6);
  color: var(--color-primary, #0e7a66);
  margin-bottom: 6px;
}

.rv-card-top h2 {
  margin: 0 0 4px;
  font-size: 19px;
  font-weight: 800;
}

.rv-card-top p {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-edit-btn {
  height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: var(--color-surface, #ffffff);
  color: var(--color-primary, #0e7a66);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.rv-edit-btn:hover {
  border-color: var(--color-primary, #0e7a66);
}

.rv-spec-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 20px;
}

.rv-spec-grid > div {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--color-surface-subtle, #f0faf6);
  border: 1px solid var(--color-border, #e3ebe8);
}

.rv-spec-grid dt {
  font-size: 11.5px;
  color: var(--color-text-muted, #5b6b66);
  margin-bottom: 3px;
}

.rv-spec-grid dd {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.rv-policy h3 {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 750;
}

.rv-policy ul {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 6px;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}

.rv-summary {
  position: sticky;
  top: 96px;
}

.rv-summary h3 {
  margin: 0 0 16px;
  font-size: 17px;
  font-weight: 800;
}

.rv-kv {
  margin: 0;
  display: grid;
  gap: 10px;
}

.rv-kv > div {
  display: flex;
  justify-content: space-between;
  font-size: 13.5px;
}

.rv-kv dt {
  color: var(--color-text-muted, #5b6b66);
}

.rv-kv dd {
  margin: 0;
  font-weight: 700;
}

.rv-total {
  margin: 16px 0;
  padding-top: 14px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.rv-total span {
  font-size: 14.5px;
  font-weight: 750;
}

.rv-total strong {
  font-size: 26px;
  font-weight: 800;
  color: var(--color-primary, #0e7a66);
}

.rv-mono {
  font-variant-numeric: tabular-nums;
}

.rv-primary-btn {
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
}

[data-theme='dark'] .rv-primary-btn {
  color: #063b33;
}

@media (max-width: 960px) {
  .rv-grid {
    grid-template-columns: 1fr;
  }
  .rv-summary {
    position: static;
  }
}

@media (max-width: 600px) {
  .rv-spec-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 960px) {
  .rv-page { padding: 18px clamp(12px, 4vw, 24px) 48px; }
  .rv-wrap { width: 100%; min-width: 0; }
  .rv-wrap :is(section, article, form, fieldset, aside) { min-width: 0; }
  .rv-wrap :is(input, select, textarea, button) { max-width: 100%; }
  .rv-wrap :is(h1, h2, h3, p, strong) { overflow-wrap: anywhere; }
}
@media (max-width: 600px) {
  .rv-card { padding: 18px 16px; border-radius: 18px; }
  .rv-wrap :is(.booking-summary-card, .summary-card) { position: static; width: 100%; }
}
</style>
