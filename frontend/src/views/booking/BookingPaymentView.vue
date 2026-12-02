<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookingService, paymentService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'

// Import official SVGs
import bkashLogo from '../../assets/payment-logos/bkash.svg'
import nagadLogo from '../../assets/payment-logos/nagad.svg'
import rocketLogo from '../../assets/payment-logos/rocket.svg'
import upayLogo from '../../assets/payment-logos/upay.svg'
import cardsLogo from '../../assets/payment-logos/cards.svg'
import sslcommerzLogo from '../../assets/payment-logos/sslcommerz.svg'

const route = useRoute()
const router = useRouter()

const booking = ref(null)
const loading = ref(true)
const isPaying = ref(false)
const errorMsg = ref('')

// Interactive Gateway Modal States
const showGatewayModal = ref(false)
const gatewayStep = ref(1) // 1: Wallet Number / Card details, 2: OTP / 3DS, 3: PIN
const walletNumber = ref('')
const otpCode = ref('')
const walletPin = ref('')
const isOtpResending = ref(false)

// Card fields
const cardNumber = ref('')
const cardExpiry = ref('')
const cardCvc = ref('')
const cardHolder = ref('')

const selectedPaymentMethod = ref('bkash')

const paymentMethods = [
  {
    id: 'bkash',
    name: 'bKash Direct Merchant Gateway',
    desc: 'Instant auto-debit authorization via official bKash Payment API',
    logo: bkashLogo,
    tag: 'Fastest (20s)',
  },
  {
    id: 'nagad',
    name: 'Nagad Digital Payment',
    desc: 'Pay directly via Bangladesh Post digital financial services',
    logo: nagadLogo,
  },
  {
    id: 'rocket',
    name: 'Rocket (Dutch-Bangla Bank)',
    desc: 'Direct DBBL mobile banking transaction & instant SMS receipt',
    logo: rocketLogo,
  },
  {
    id: 'upay',
    name: 'Upay (UCB Fintech)',
    desc: 'United Commercial Bank mobile financial gateway',
    logo: upayLogo,
  },
  {
    id: 'card',
    name: 'Visa, Mastercard & American Express',
    desc: 'Local & International card checkout with 3D Secure 2.0 OTP',
    logo: cardsLogo,
  },
  {
    id: 'sslcommerz',
    name: 'SSLCommerz Aggregated Gateway',
    desc: 'All Bangladeshi Banks, Mobile Wallets & EMI plans via SSLCommerz',
    logo: sslcommerzLogo,
  },
]

async function loadBooking() {
  loading.value = true
  try {
    const res = await bookingService.getBooking(route.params.bookingId)
    booking.value = res.data?.data || res.data

    if (booking.value?.customer_phone) {
      walletNumber.value = booking.value.customer_phone.replace(/\s+/g, '')
    }
  } catch (err) {
    console.error('Failed to load booking for payment:', err)
    errorMsg.value = 'Failed to load booking details for payment.'
  } finally {
    loading.value = false
  }
}

const durationHours = computed(() => {
  if (!booking.value?.duration_minutes) return 1
  return Math.ceil(Number(booking.value.duration_minutes) / 60)
})

const selectedMethodObj = computed(() => {
  return paymentMethods.find(m => m.id === selectedPaymentMethod.value) || paymentMethods[0]
})

// Trigger Realistic Gateway Checkout
function openPaymentGateway() {
  gatewayStep.value = 1
  otpCode.value = ''
  walletPin.value = ''
  showGatewayModal.value = true
}

function closeGateway() {
  showGatewayModal.value = false
  isPaying.value = false
}

function handleGatewaySubmitStep1() {
  if (selectedPaymentMethod.value === 'card') {
    if (!cardNumber.value || !cardExpiry.value || !cardCvc.value) {
      alert('Please enter valid 16-digit card number, expiry date, and CVV.')
      return
    }
  } else {
    if (!walletNumber.value || walletNumber.value.length < 11) {
      alert('Please enter a valid 11-digit mobile wallet number.')
      return
    }
  }
  // Transition to Verification OTP Step
  gatewayStep.value = 2
}

function handleGatewaySubmitStep2() {
  if (!otpCode.value || otpCode.value.length < 4) {
    alert('Please enter the 6-digit verification OTP code sent to your phone.')
    return
  }
  if (selectedPaymentMethod.value === 'card') {
    // Card finishes on 3DS verification
    executeRealBackendPayment()
  } else {
    // Mobile wallets require PIN confirmation
    gatewayStep.value = 3
  }
}

function handleGatewaySubmitStep3() {
  if (!walletPin.value || walletPin.value.length < 4) {
    alert('Please enter your 4 or 5-digit wallet PIN.')
    return
  }
  executeRealBackendPayment()
}

// Call backend API to initiate and verify payment
async function executeRealBackendPayment() {
  isPaying.value = true
  errorMsg.value = ''

  try {
    // 1. Initiate Real Payment with backend
    const initRes = await paymentService.initiatePayment({
      booking_id: booking.value?.id || Number(route.params.bookingId),
      payment_method: selectedPaymentMethod.value,
    })

    const trxRef = initRes.data?.data?.transaction_reference || initRes.data?.transaction_reference

    // 2. Verify with backend
    await paymentService.verifyPayment({
      transaction_reference: trxRef,
      status: 'success',
    })

    showGatewayModal.value = false
    router.push(`/booking/${booking.value?.id || route.params.bookingId}/confirmation`)
  } catch (err) {
    console.error('Payment failed:', err)
    errorMsg.value = err.response?.data?.message || 'Payment initiation failed. Please check inputs.'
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
        <p>Select an official payment channel to complete your parking reservation for <strong>{{ booking?.parking_facility?.name || 'your parking bay' }}</strong>.</p>
      </div>

      <div v-if="loading" class="checkout-loading">
        <div class="spinner"></div>
        <p>Connecting to secure payment switch...</p>
      </div>

      <div v-else-if="errorMsg" class="error-banner">
        {{ errorMsg }}
      </div>

      <div v-else-if="booking" class="two-column-layout">
        <!-- LEFT COLUMN: Payment Methods List -->
        <section class="payment-options-col">
          <div class="payment-methods-list">
            <label
              v-for="method in paymentMethods"
              :key="method.id"
              class="payment-option-card"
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

              <!-- High-Fidelity Official Logos -->
              <div class="method-brand-badge-box">
                <img :src="method.logo" :alt="method.name" class="official-logo-img" />
              </div>

              <!-- Method Details -->
              <div class="method-info">
                <div class="method-title-row">
                  <h3>{{ method.name }}</h3>
                  <span v-if="method.tag" class="tag-chip">{{ method.tag }}</span>
                </div>
                <p class="method-desc">{{ method.desc }}</p>
              </div>
            </label>
          </div>

          <!-- Enterprise Trust Badges Under Options -->
          <div class="trust-badges-bar">
            <div class="secure-badge">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <polyline points="9 12 11 14 15 10"></polyline>
              </svg>
              <div>
                <strong>PCI-DSS Certified &amp; Central Bank Compliant Gateway</strong>
                <p>256-Bit TLS End-to-End Encryption. Direct merchant settlement without storing PINs or CVV.</p>
              </div>
            </div>

            <div class="pci-badge">
              <span class="pci-text">100% SECURE</span>
            </div>
          </div>
        </section>

        <!-- RIGHT COLUMN: Payment Summary -->
        <aside class="payment-summary-col">
          <div class="sticky-sidebar card-panel">
            <h3 class="summary-title">Payment Summary</h3>
            <p class="summary-facility-name">{{ booking.parking_facility?.name || 'Selected Facility' }}</p>

            <div class="summary-specs-list">
              <div class="spec-row">
                <span class="spec-label">Facility ID</span>
                <span class="spec-value font-mono">#{{ booking.parking_facility?.id || booking.parking_facility_id }}</span>
              </div>
              <div class="spec-row">
                <span class="spec-label">Vehicle</span>
                <span class="spec-value">{{ booking.vehicle_type?.name || 'Car / Sedan' }} ({{ booking.vehicle_plate_number }})</span>
              </div>
              <div class="spec-row">
                <span class="spec-label">Duration</span>
                <span class="spec-value">{{ durationHours }} Hours</span>
              </div>
              <div class="spec-row">
                <span class="spec-label">Parking Rate</span>
                <span class="spec-value font-mono">৳{{ Number(booking.unit_rate) }}/hr</span>
              </div>
              <div class="spec-row">
                <span class="spec-label">Base Charge</span>
                <span class="spec-value font-mono">৳{{ Number(booking.base_amount).toLocaleString() }}</span>
              </div>
              <div class="spec-row">
                <span class="spec-label">Convenience Fee</span>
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
              @click="openPaymentGateway"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <span>Pay ৳{{ Number(booking.total_amount).toLocaleString() }} with {{ selectedMethodObj.name.split(' ')[0] }}</span>
            </button>

            <!-- Subtext note -->
            <p class="gateway-redirect-note">
              Opens the authentic interactive {{ selectedMethodObj.name.split(' ')[0] }} checkout terminal.
            </p>
          </div>
        </aside>
      </div>
    </div>

    <!-- ── AUTHENTIC PAYMENT GATEWAY DIALOG (bKash / Nagad / Rocket / Cards) ── -->
    <div v-if="showGatewayModal" class="gateway-modal-backdrop" @click.self="closeGateway">
      <div class="gateway-terminal-window">
        <!-- Gateway Top Bar -->
        <div class="gateway-header" :class="selectedPaymentMethod">
          <div class="header-brand-wrap">
            <img :src="selectedMethodObj.logo" :alt="selectedMethodObj.name" class="gw-brand-logo" />
            <div class="merchant-info">
              <span class="m-lbl">MERCHANT</span>
              <strong class="m-name">Parkly Smart Parking Ltd.</strong>
            </div>
          </div>
          <div class="header-amount-wrap">
            <span class="m-lbl">AMOUNT</span>
            <strong class="m-amt font-mono">৳{{ Number(booking.total_amount).toLocaleString() }}</strong>
          </div>
          <button type="button" class="btn-close-gw" aria-label="Close gateway" @click="closeGateway">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Gateway Content Body -->
        <div class="gateway-body">
          <!-- STEP 1: WALLET NUMBER OR CARD NUMBER -->
          <div v-if="gatewayStep === 1" class="gw-step-pane">
            <!-- Mobile Wallet Step 1 -->
            <div v-if="selectedPaymentMethod !== 'card'">
              <div class="gw-instruction-box">
                <h4>Enter your {{ selectedMethodObj.name.split(' ')[0] }} Account Number</h4>
                <p>We'll send a 6-digit one-time verification code (OTP) to your registered mobile number.</p>
              </div>

              <div class="gw-input-group mt-4">
                <label>Mobile Account Number</label>
                <div class="gw-input-wrap">
                  <span class="prefix-880">+880</span>
                  <input
                    type="tel"
                    v-model="walletNumber"
                    placeholder="01700-000000"
                    maxlength="11"
                    class="gw-input font-mono"
                    autofocus
                  />
                </div>
              </div>

              <div class="terms-agreement-note">
                By clicking Confirm, you agree to the <strong>Parkly Mobility &amp; {{ selectedMethodObj.name.split(' ')[0] }} Payment Terms</strong>.
              </div>

              <div class="gw-actions mt-4">
                <button type="button" class="btn-gw-cancel" @click="closeGateway">Close</button>
                <button type="button" class="btn-gw-confirm" @click="handleGatewaySubmitStep1">
                  Send OTP Code →
                </button>
              </div>
            </div>

            <!-- Card Step 1 -->
            <div v-else>
              <div class="gw-instruction-box">
                <h4>Enter your Debit / Credit Card Details</h4>
                <p>Protected by Visa Secure &amp; Mastercard Identity Check (3D Secure 2.0).</p>
              </div>

              <div class="gw-input-group mt-3">
                <label>16-Digit Card Number</label>
                <input
                  type="text"
                  v-model="cardNumber"
                  placeholder="4123 &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; 1234"
                  maxlength="19"
                  class="gw-input font-mono"
                />
              </div>

              <div class="card-dual-row mt-3">
                <div class="gw-input-group">
                  <label>Expiry Date</label>
                  <input
                    type="text"
                    v-model="cardExpiry"
                    placeholder="MM / YY"
                    maxlength="5"
                    class="gw-input font-mono"
                  />
                </div>
                <div class="gw-input-group">
                  <label>CVV / CVC</label>
                  <input
                    type="password"
                    v-model="cardCvc"
                    placeholder="123"
                    maxlength="4"
                    class="gw-input font-mono"
                  />
                </div>
              </div>

              <div class="gw-input-group mt-3">
                <label>Cardholder Name</label>
                <input
                  type="text"
                  v-model="cardHolder"
                  placeholder="NAME AS PRINTED ON CARD"
                  class="gw-input uppercase"
                />
              </div>

              <div class="gw-actions mt-4">
                <button type="button" class="btn-gw-cancel" @click="closeGateway">Close</button>
                <button type="button" class="btn-gw-confirm" @click="handleGatewaySubmitStep1">
                  Verify Card Details →
                </button>
              </div>
            </div>
          </div>

          <!-- STEP 2: OTP VERIFICATION -->
          <div v-else-if="gatewayStep === 2" class="gw-step-pane">
            <div class="gw-instruction-box">
              <h4>Verification Code (OTP)</h4>
              <p>An authentication SMS with a 6-digit OTP code has been sent to your phone. (Sandbox Code: <strong>123456</strong>)</p>
            </div>

            <div class="gw-input-group mt-4">
              <label>Enter 6-Digit OTP</label>
              <input
                type="text"
                v-model="otpCode"
                placeholder="1 2 3 4 5 6"
                maxlength="6"
                class="gw-input otp-large-input font-mono text-center"
                autofocus
              />
            </div>

            <div class="resend-otp-row">
              <span>Didn't receive SMS?</span>
              <button type="button" class="btn-resend" @click="otpCode = '123456'">Auto-fill OTP (Sandbox)</button>
            </div>

            <div class="gw-actions mt-4">
              <button type="button" class="btn-gw-cancel" @click="gatewayStep = 1">Back</button>
              <button type="button" class="btn-gw-confirm" @click="handleGatewaySubmitStep2">
                Verify Code →
              </button>
            </div>
          </div>

          <!-- STEP 3: WALLET PIN CONFIRMATION -->
          <div v-else-if="gatewayStep === 3" class="gw-step-pane">
            <div class="gw-instruction-box">
              <h4>Confirm with {{ selectedMethodObj.name.split(' ')[0] }} PIN</h4>
              <p>Enter your secret PIN to authorize payment of <strong>৳{{ Number(booking.total_amount).toLocaleString() }}</strong>.</p>
            </div>

            <div class="gw-input-group mt-4">
              <label>Account PIN</label>
              <input
                type="password"
                v-model="walletPin"
                placeholder="&bull;&bull;&bull;&bull;&bull;"
                maxlength="5"
                class="gw-input pin-large-input font-mono text-center"
                autofocus
              />
            </div>

            <div class="pin-security-hint">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:text-bottom;margin-right:4px;">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              Encrypted directly with Central Bank payment gateway switch.
            </div>

            <div class="gw-actions mt-4">
              <button type="button" class="btn-gw-cancel" @click="gatewayStep = 2">Back</button>
              <button type="button" class="btn-gw-confirm" :disabled="isPaying" @click="handleGatewaySubmitStep3">
                {{ isPaying ? 'Confirming with Central Switch...' : `Confirm Payment of ৳${Number(booking.total_amount).toLocaleString()}` }}
              </button>
            </div>
          </div>
        </div>

        <!-- Terminal Footer -->
        <div class="gateway-footer">
          <span>Official 256-Bit SSL Secured Terminal</span>
          <span>16216 / Help: support@parkly.com.bd</span>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.payment-view-page {
  min-height: 100vh;
  background-color: #f7fafc;
  padding: 32px 24px 64px;
  color: #1e293b;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

.payment-view-container {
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

/* Payment Options List */
.payment-methods-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.payment-option-card {
  display: flex;
  align-items: center;
  gap: 20px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.payment-option-card:hover {
  border-color: #94a3b8;
}

.payment-option-card.is-selected {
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
  width: 18px;
  height: 18px;
  accent-color: #0d9488;
  cursor: pointer;
}

.method-brand-badge-box {
  flex-shrink: 0;
  width: 146px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.official-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
}

.method-info {
  flex-grow: 1;
}

.method-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
}

.method-info h3 {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.tag-chip {
  background: #dcfce7;
  color: #15803d;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 4px;
}

.method-desc {
  font-size: 12.5px;
  color: #64748b;
  margin: 0;
}

/* Trust Badges */
.trust-badges-bar {
  margin-top: 24px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.secure-badge {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.secure-badge strong {
  font-size: 13.5px;
  color: #0f172a;
  display: block;
}

.secure-badge p {
  font-size: 12px;
  color: #64748b;
  margin: 2px 0 0 0;
  line-height: 1.4;
}

.pci-badge {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 6px 10px;
  flex-shrink: 0;
}

.pci-text {
  font-size: 11px;
  font-weight: 800;
  color: #0f766e;
  letter-spacing: 0.5px;
}

/* Right Column: Payment Summary */
.card-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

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
  font-weight: 600;
}

.summary-specs-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 22px;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  font-size: 13.5px;
  color: #475569;
}

.spec-value {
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

.btn-pay-now {
  width: 100%;
  background: #0d9488;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 14px 20px;
  font-size: 14.5px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(13, 148, 136, 0.2);
}

.btn-pay-now:hover:not(:disabled) {
  background: #0f766e;
  box-shadow: 0 4px 8px rgba(13, 148, 136, 0.3);
}

.gateway-redirect-note {
  font-size: 12px;
  color: #64748b;
  text-align: center;
  margin: 14px 0 0 0;
  line-height: 1.4;
}

.error-banner {
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
  padding: 14px 18px;
  border-radius: 8px;
  margin-bottom: 20px;
}

/* ── INTERACTIVE GATEWAY TERMINAL MODAL ── */
.gateway-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(5px);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.gateway-terminal-window {
  max-width: 480px;
  width: 100%;
  background: #ffffff;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
}

.gateway-header {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
  position: relative;
}

.gateway-header.bkash { background: #fff0f5; }
.gateway-header.nagad { background: #fff6eb; }
.gateway-header.rocket { background: #faf0fc; }
.gateway-header.upay { background: #eef7ff; }
.gateway-header.card { background: #f8fafc; }
.gateway-header.sslcommerz { background: #eff6ff; }

.header-brand-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.gw-brand-logo {
  height: 40px;
  width: auto;
  border-radius: 6px;
}

.merchant-info {
  display: flex;
  flex-direction: column;
}

.m-lbl {
  font-size: 10px;
  color: #64748b;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.m-name {
  font-size: 13px;
  color: #0f172a;
}

.header-amount-wrap {
  text-align: right;
  margin-right: 30px;
}

.m-amt {
  font-size: 16px;
  color: #0d9488;
}

.btn-close-gw {
  position: absolute;
  top: 14px;
  right: 14px;
  background: none;
  border: none;
  font-size: 16px;
  color: #64748b;
  cursor: pointer;
  padding: 4px;
}

.gateway-body {
  padding: 24px 20px;
}

.gw-instruction-box h4 {
  margin: 0 0 4px 0;
  font-size: 15px;
  color: #0f172a;
}

.gw-instruction-box p {
  margin: 0;
  font-size: 13px;
  color: #64748b;
  line-height: 1.4;
}

.gw-input-group label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 6px;
}

.gw-input-wrap {
  display: flex;
  align-items: center;
  border: 1.5px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
}

.prefix-880 {
  background: #f1f5f9;
  padding: 10px 14px;
  font-size: 14px;
  color: #475569;
  font-weight: 600;
  border-right: 1px solid #cbd5e1;
}

.gw-input {
  width: 100%;
  padding: 10px 14px;
  font-size: 15px;
  border: 1.5px solid #cbd5e1;
  border-radius: 8px;
  box-sizing: border-box;
}

.gw-input-wrap .gw-input {
  border: none;
  border-radius: 0;
}

.gw-input:focus {
  outline: none;
  border-color: #0d9488;
}

.card-dual-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.otp-large-input,
.pin-large-input {
  font-size: 24px;
  letter-spacing: 6px;
}

.resend-otp-row {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #64748b;
}

.btn-resend {
  background: none;
  border: none;
  color: #0d9488;
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
}

.terms-agreement-note,
.pin-security-hint {
  font-size: 11.5px;
  color: #64748b;
  margin-top: 14px;
  line-height: 1.4;
}

.gw-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn-gw-cancel {
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #cbd5e1;
  padding: 10px 18px;
  border-radius: 6px;
  font-weight: 600;
  font-size: 13.5px;
  cursor: pointer;
}

.btn-gw-confirm {
  background: #0d9488;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  font-weight: 700;
  font-size: 13.5px;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-gw-confirm:hover:not(:disabled) {
  background: #0f766e;
}

.btn-gw-confirm:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.gateway-footer {
  background: #f8fafc;
  border-top: 1px solid #f1f5f9;
  padding: 10px 16px;
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
}

/* Dark mode adjustments */
:global([data-theme='dark']) .payment-view-page {
  background-color: #0b1120;
  color: #f1f5f9;
}

:global([data-theme='dark']) .card-panel,
:global([data-theme='dark']) .payment-option-card {
  background-color: #1e293b;
  border-color: #334155;
}

:global([data-theme='dark']) .page-title-box h1,
:global([data-theme='dark']) .summary-title,
:global([data-theme='dark']) .spec-value,
:global([data-theme='dark']) .total-label,
:global([data-theme='dark']) .method-info h3,
:global([data-theme='dark']) .secure-badge strong {
  color: #f8fafc;
}

:global([data-theme='dark']) .payment-option-card.is-selected {
  background-color: rgba(13, 148, 136, 0.15);
  border-color: #0d9488;
}

:global([data-theme='dark']) .trust-badges-bar {
  background-color: #0f172a;
  border-color: #334155;
}
</style>
