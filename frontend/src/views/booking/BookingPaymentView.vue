<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookingService, paymentService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'

// Official payment logos
import bkashLogo from '../../assets/payment-logos/bkash.png'
import nagadLogo from '../../assets/payment-logos/nagad.png'
import rocketLogo from '../../assets/payment-logos/rocket.png'
import upayLogo from '../../assets/payment-logos/upay.png'
import cardsLogo from '../../assets/payment-logos/cards.jpg'
import sslcommerzLogo from '../../assets/payment-logos/sslcommerz.png'

const route = useRoute()
const router = useRouter()

const booking = ref(null)
const loading = ref(true)
const isPaying = ref(false)
const errorMsg = ref('')

const activeCategory = ref('online') // 'online' | 'card' | 'bank'
const selectedPaymentMethod = ref('bkash')

const paymentMethods = [
  {
    id: 'bkash',
    shortName: 'bKash',
    name: 'bKash Direct Merchant Gateway',
    desc: 'Instant auto-debit authorization via official bKash Payment API',
    logo: bkashLogo,
    tag: 'Fastest (20s)',
    categories: ['online'],
  },
  {
    id: 'nagad',
    shortName: 'Nagad',
    name: 'Nagad Digital Payment',
    desc: 'Pay directly via Bangladesh Post digital financial services',
    logo: nagadLogo,
    categories: ['online'],
  },
  {
    id: 'rocket',
    shortName: 'Rocket',
    name: 'Rocket (Dutch-Bangla Bank)',
    desc: 'Direct DBBL mobile banking transaction & instant SMS receipt',
    logo: rocketLogo,
    categories: ['online', 'bank'],
  },
  {
    id: 'upay',
    shortName: 'Upay',
    name: 'Upay (UCB Fintech)',
    desc: 'United Commercial Bank mobile financial gateway',
    logo: upayLogo,
    categories: ['online'],
  },
  {
    id: 'card',
    shortName: 'Card',
    name: 'Visa, Mastercard & American Express',
    desc: 'Local & International card checkout with 3D Secure 2.0 OTP',
    logo: cardsLogo,
    categories: ['online', 'card'],
  },
  {
    id: 'sslcommerz',
    shortName: 'SSLCommerz',
    name: 'SSLCommerz Aggregated Gateway',
    desc: 'All Bangladeshi Banks, Mobile Wallets & EMI plans via SSLCommerz',
    logo: sslcommerzLogo,
    categories: ['online', 'card', 'bank'],
  },
]

const filteredMethods = computed(() => {
  return paymentMethods.filter((m) => m.categories.includes(activeCategory.value))
})

function switchCategory(cat) {
  activeCategory.value = cat
  const first = filteredMethods.value[0]
  if (first && !filteredMethods.value.some((m) => m.id === selectedPaymentMethod.value)) {
    selectedPaymentMethod.value = first.id
  }
}

async function loadBooking() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await bookingService.getBooking(route.params.bookingId)
    booking.value = res.data?.data || res.data
  } catch (err) {
    console.error('Failed to load booking for payment:', err)
    errorMsg.value = err.response?.data?.message || 'Failed to load booking details for payment.'
  } finally {
    loading.value = false
  }
}

const durationHours = computed(() => {
  if (!booking.value?.duration_minutes) return 1
  return Math.ceil(Number(booking.value.duration_minutes) / 60)
})

const selectedMethodObj = computed(() => {
  return paymentMethods.find((m) => m.id === selectedPaymentMethod.value) || paymentMethods[0]
})

const facilityInfo = computed(() => {
  return booking.value?.parking_facility || booking.value?.parkingFacility || {}
})

const vehicleInfo = computed(() => {
  return booking.value?.vehicle_type || booking.value?.vehicleType || {}
})

async function handlePayNow() {
  if (!booking.value || isPaying.value) return
  isPaying.value = true
  errorMsg.value = ''

  try {
    // 1. Initiate real sandbox payment via backend API
    const initRes = await paymentService.initiatePayment({
      booking_id: booking.value.id || Number(route.params.bookingId),
      payment_method: selectedPaymentMethod.value,
    })

    const trxRef = initRes.data?.data?.transaction_reference || initRes.data?.transaction_reference

    // 2. Verify transaction via backend sandbox callback API
    await paymentService.verifyPayment({
      transaction_reference: trxRef,
      status: 'success',
    })

    // 3. Navigate directly to Confirmation & Digital Pass
    router.push(`/booking/${booking.value.id || route.params.bookingId}/confirmation`)
  } catch (err) {
    console.error('Payment failed:', err)
    errorMsg.value = err.response?.data?.message || 'Payment authorization failed. Please try again.'
  } finally {
    isPaying.value = false
  }
}

onMounted(loadBooking)
</script>

<template>
  <main class="payment-view-page">
    <div class="payment-view-container">
      <!-- 4-Stage Stepper Header -->
      <CheckoutProgress :current-step="3" />

      <!-- Page Headings -->
      <div class="page-title-box">
        <div class="title-meta-badge">STAGE 03 &bull; SECURE PAYMENT GATEWAY</div>
        <h1>Choose Your Payment Method</h1>
        <p>
          Complete your parking reservation for
          <strong>{{ facilityInfo.name || 'your selected parking bay' }}</strong>.
        </p>
      </div>

      <div v-if="loading" class="checkout-loading">
        <div class="spinner"></div>
        <p>Connecting to secure payment switch...</p>
      </div>

      <div v-else-if="errorMsg && !booking" class="error-banner">
        {{ errorMsg }}
      </div>

      <div v-else-if="booking" class="two-column-layout">
        <!-- LEFT COLUMN: Unified Payment Card -->
        <section class="payment-card-panel">
          <!-- 3-Tab Segmented Switcher -->
          <div class="payment-tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              class="payment-tab-btn"
              :class="{ 'is-active': activeCategory === 'online' }"
              @click="switchCategory('online')"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              <span>Online Payment</span>
            </button>

            <button
              type="button"
              role="tab"
              class="payment-tab-btn"
              :class="{ 'is-active': activeCategory === 'card' }"
              @click="switchCategory('card')"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                <line x1="1" y1="10" x2="23" y2="10" />
              </svg>
              <span>Card Payment</span>
            </button>

            <button
              type="button"
              role="tab"
              class="payment-tab-btn"
              :class="{ 'is-active': activeCategory === 'bank' }"
              @click="switchCategory('bank')"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 2 7 22 7 12 2" />
                <polyline points="2 17 22 17" />
                <line x1="6" y1="10" x2="6" y2="17" />
                <line x1="10" y1="10" x2="10" y2="17" />
                <line x1="14" y1="10" x2="14" y2="17" />
                <line x1="18" y1="10" x2="18" y2="17" />
              </svg>
              <span>Bank Transfer</span>
            </button>
          </div>

          <!-- Payment Methods List -->
          <div class="payment-methods-list">
            <label
              v-for="method in filteredMethods"
              :key="method.id"
              class="payment-option-row"
              :class="{ 'is-selected': selectedPaymentMethod === method.id }"
            >
              <div class="radio-col">
                <input
                  type="radio"
                  name="paymentMethod"
                  :value="method.id"
                  v-model="selectedPaymentMethod"
                  class="custom-radio-input"
                />
              </div>

              <div class="method-brand-badge-box">
                <img :src="method.logo" :alt="method.name" :class="['official-logo-img', `logo-${method.id}`]" />
              </div>

              <div class="method-info">
                <div class="method-title-row">
                  <h3>{{ method.name }}</h3>
                  <span v-if="method.tag" class="tag-chip">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    {{ method.tag }}
                  </span>
                </div>
                <p class="method-desc">{{ method.desc }}</p>
              </div>
            </label>
          </div>

          <div v-if="errorMsg" class="error-banner mt-4">
            {{ errorMsg }}
          </div>

          <!-- PCI-DSS Trust Footer -->
          <div class="trust-badges-bar">
            <div class="secure-badge">
              <div class="shield-icon-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </div>
              <div>
                <strong>PCI-DSS Certified &amp; Central Bank Compliant Gateway</strong>
                <p>256-Bit TLS End-to-End Encryption. Your payment is 100% secure with no PIN or CVV stored.</p>
              </div>
            </div>

            <div class="pci-badge">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>100% Secure</span>
            </div>
          </div>
        </section>

        <!-- RIGHT COLUMN: Facility Hero + Booking Summary -->
        <aside class="payment-summary-col">
          <div class="sticky-sidebar summary-card">
            <!-- Top Facility Photo Banner -->
            <div class="facility-banner">
              <img src="/images/parking/parking-main.jpg" alt="Parking Facility" class="facility-banner-img" />
              <div class="facility-banner-overlay">
                <div class="facility-title-row">
                  <h3>{{ facilityInfo.name || 'Selected Parking Facility' }}</h3>
                  <span class="verified-tick" title="Verified Facility">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#0d9488" stroke="#ffffff" stroke-width="2.5">
                      <circle cx="12" cy="12" r="10" stroke="none" />
                      <polyline points="8 12 11 15 16 9" fill="none" />
                    </svg>
                  </span>
                </div>
                <p class="facility-banner-addr">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{{ facilityInfo.address_text || facilityInfo.location?.name || 'Dhaka, Bangladesh' }}</span>
                </p>
              </div>
            </div>

            <!-- Booking Summary Body -->
            <div class="summary-body">
              <div class="summary-header">
                <span class="summary-icon-badge">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2">
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                  </svg>
                </span>
                <h3>Booking Summary</h3>
              </div>

              <div class="summary-specs-list">
                <div class="spec-row">
                  <span class="spec-label">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                      <circle cx="7" cy="17" r="2" />
                      <circle cx="17" cy="17" r="2" />
                    </svg>
                    <span>Vehicle</span>
                  </span>
                  <span class="spec-value">
                    {{ vehicleInfo.name || 'Car/Sedan' }}<template v-if="booking.vehicle_plate_number"> ({{ booking.vehicle_plate_number }})</template>
                  </span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>Duration</span>
                  </span>
                  <span class="spec-value">{{ durationHours }} {{ durationHours === 1 ? 'Hour' : 'Hours' }}</span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="18" height="18" rx="3" />
                      <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
                    </svg>
                    <span>Parking Rate</span>
                  </span>
                  <span class="spec-value font-mono">৳{{ Number(booking.unit_rate).toLocaleString() }} / hour</span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                    </svg>
                    <span>Base Charge</span>
                  </span>
                  <span class="spec-value font-mono">৳{{ Number(booking.base_amount).toLocaleString() }}</span>
                </div>

                <div class="spec-row">
                  <span class="spec-label">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                      <line x1="7" y1="7" x2="7.01" y2="7" />
                    </svg>
                    <span>Convenience Fee</span>
                  </span>
                  <span class="spec-value font-mono">৳0</span>
                </div>

                <div class="price-divider"></div>

                <div class="spec-row total-highlight">
                  <span class="total-label">Total Payable</span>
                  <span class="total-amount font-mono">৳{{ Number(booking.total_amount).toLocaleString() }}</span>
                </div>
              </div>

              <!-- Pay Now Button -->
              <button
                type="button"
                class="btn-pay-now"
                :disabled="isPaying"
                @click="handlePayNow"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>
                  {{ isPaying ? 'Processing Payment...' : `Pay ৳${Number(booking.total_amount).toLocaleString()} with ${selectedMethodObj.shortName}` }}
                </span>
                <svg v-if="!isPaying" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>

              <!-- Security Redirect Note Box -->
              <div class="redirect-info-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
                <div>
                  <strong>Secure payment via {{ selectedMethodObj.shortName }} merchant gateway.</strong>
                  <span>You will be redirected to {{ selectedMethodObj.shortName }} to complete the payment.</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.payment-view-page {
  min-height: 100vh;
  background-color: #f8fafc;
  padding: 28px 24px 64px;
  color: #1e293b;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

.payment-view-container {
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
  width: 38px;
  height: 38px;
  border: 3px solid rgba(13, 148, 136, 0.2);
  border-top-color: #0d9488;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.page-title-box {
  margin-bottom: 24px;
}

.title-meta-badge {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.8px;
  color: #0d9488;
  margin-bottom: 4px;
}

.page-title-box h1 {
  font-size: 28px;
  font-weight: 800;
  color: #0f172a;
  margin: 0 0 6px 0;
  letter-spacing: -0.4px;
}

.page-title-box p {
  font-size: 14px;
  color: #64748b;
  margin: 0;
}

.two-column-layout {
  display: grid;
  grid-template-columns: 1fr 370px;
  gap: 24px;
  align-items: start;
}

@media (max-width: 960px) {
  .two-column-layout {
    grid-template-columns: 1fr;
  }
}

/* Left Unified Card */
.payment-card-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
}

/* 3-Tab Segmented Bar */
.payment-tabs-bar {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 4px;
  gap: 4px;
  margin-bottom: 18px;
}

.payment-tab-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 12px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #475569;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.payment-tab-btn:hover:not(.is-active) {
  color: #0f172a;
  background: rgba(255, 255, 255, 0.7);
}

.payment-tab-btn.is-active {
  background: #0d9488;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(13, 148, 136, 0.25);
}

@media (max-width: 580px) {
  .payment-tabs-bar {
    grid-template-columns: 1fr;
  }
}

/* Payment Methods List */
.payment-methods-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.payment-option-row {
  display: flex;
  align-items: center;
  gap: 16px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 16px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.payment-option-row:hover {
  border-color: #94a3b8;
}

.payment-option-row.is-selected {
  border-color: #0d9488;
  background: #f0fdfa;
  box-shadow: 0 0 0 1px #0d9488;
}

.radio-col {
  display: flex;
  align-items: center;
  justify-content: center;
}

.custom-radio-input {
  width: 17px;
  height: 17px;
  accent-color: #0d9488;
  cursor: pointer;
}

.method-brand-badge-box {
  flex-shrink: 0;
  width: 132px;
  height: 44px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 4px 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  overflow: hidden;
}

.official-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.logo-bkash,
.logo-nagad,
.logo-rocket,
.logo-upay {
  transform: scale(1.75);
}

.method-info {
  flex-grow: 1;
  min-width: 0;
}

.method-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 2px;
}

.method-info h3 {
  font-size: 14.5px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #dcfce7;
  color: #15803d;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
}

.method-desc {
  font-size: 12.5px;
  color: #64748b;
  margin: 0;
}

/* PCI-DSS Trust Footer */
.trust-badges-bar {
  margin-top: 16px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.secure-badge {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.shield-icon-wrap {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: #ccfbf1;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.secure-badge strong {
  font-size: 13px;
  color: #0f172a;
  display: block;
}

.secure-badge p {
  font-size: 11.5px;
  color: #64748b;
  margin: 2px 0 0 0;
  line-height: 1.4;
}

.pci-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 700;
  color: #0f766e;
  flex-shrink: 0;
}

/* Right Column: Facility Banner + Summary */
.summary-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
}

.facility-banner {
  position: relative;
  height: 148px;
  background: #0f172a;
  overflow: hidden;
}

.facility-banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.85;
}

.facility-banner-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.1) 0%, rgba(15, 23, 42, 0.86) 100%);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 16px 18px;
  color: #ffffff;
}

.facility-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.facility-title-row h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
}

.verified-tick {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.facility-banner-addr {
  margin: 0;
  font-size: 12px;
  color: #cbd5e1;
  display: flex;
  align-items: center;
  gap: 5px;
}

.summary-body {
  padding: 18px 20px 20px;
}

.summary-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.summary-icon-badge {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: #f0fdfa;
  border: 1px solid #ccfbf1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.summary-header h3 {
  margin: 0;
  font-size: 15.5px;
  font-weight: 700;
  color: #0f172a;
}

.summary-specs-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
  margin-bottom: 18px;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #475569;
  gap: 10px;
}

.spec-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #64748b;
}

.spec-value {
  color: #0f172a;
  font-weight: 600;
  text-align: right;
}

.price-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 4px 0;
}

.total-highlight {
  align-items: baseline;
  padding-top: 2px;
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

.btn-pay-now {
  width: 100%;
  background: #0d9488;
  color: #ffffff;
  border: none;
  border-radius: 9px;
  padding: 13px 18px;
  font-size: 14.5px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
  box-shadow: 0 3px 8px rgba(13, 148, 136, 0.25);
}

.btn-pay-now:hover:not(:disabled) {
  background: #0f766e;
  box-shadow: 0 5px 12px rgba(13, 148, 136, 0.32);
}

.btn-pay-now:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.redirect-info-box {
  margin-top: 14px;
  background: #f0fdfa;
  border: 1px solid #ccfbf1;
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 11.5px;
  color: #334155;
  line-height: 1.4;
}

.redirect-info-box svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.redirect-info-box strong {
  display: block;
  color: #0f172a;
  font-size: 12px;
}

.error-banner {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 13.5px;
}

.mt-4 {
  margin-top: 16px;
}

/* Dark mode */
[data-theme='dark'] .payment-view-page {
  background-color: #0b1120;
  color: #f1f5f9;
}

[data-theme='dark'] .payment-card-panel,
[data-theme='dark'] .summary-card,
[data-theme='dark'] .payment-option-row {
  background-color: #1e293b;
  border-color: #334155;
}

[data-theme='dark'] .payment-tabs-bar,
[data-theme='dark'] .trust-badges-bar {
  background-color: #0f172a;
  border-color: #334155;
}

[data-theme='dark'] .page-title-box h1,
[data-theme='dark'] .method-info h3,
[data-theme='dark'] .summary-header h3,
[data-theme='dark'] .spec-value,
[data-theme='dark'] .total-label,
[data-theme='dark'] .secure-badge strong,
[data-theme='dark'] .redirect-info-box strong {
  color: #f8fafc;
}

[data-theme='dark'] .payment-option-row.is-selected {
  background-color: rgba(13, 148, 136, 0.15);
  border-color: #0d9488;
}

[data-theme='dark'] .redirect-info-box {
  background-color: rgba(13, 148, 136, 0.1);
  border-color: rgba(13, 148, 136, 0.25);
  color: #cbd5e1;
}

[data-theme='dark'] .pci-badge {
  background-color: #1e293b;
  border-color: #475569;
  color: #5eead4;
}
</style>
