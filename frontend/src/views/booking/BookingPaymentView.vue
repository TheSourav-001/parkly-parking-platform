<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookingService, paymentService } from '../../services/bookingService'
import CheckoutProgress from '../../components/booking/CheckoutProgress.vue'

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
const isInitiating = ref(false)
const isVerifying = ref(false)
const errorMsg = ref('')

// Selected top-level channel: 'card' | 'mfs' | 'sslcommerz' | 'bank'
const selectedChannel = ref('card')
// Selected MFS provider when selectedChannel === 'mfs'
const selectedWallet = ref('bkash')

const channels = [
  {
    id: 'card',
    title: 'Debit / Credit Card',
    sub: 'Visa, Mastercard & Amex (3DS 2.0)',
    logo: cardsLogo,
  },
  {
    id: 'mfs',
    title: 'Mobile Banking (MFS)',
    sub: 'bKash, Nagad, Rocket & Upay',
    logo: bkashLogo,
  },
  {
    id: 'sslcommerz',
    title: 'SSLCommerz Sandbox',
    sub: 'Hosted Multi-Channel Gateway',
    logo: sslcommerzLogo,
  },
  {
    id: 'bank',
    title: 'Bank Transfer',
    sub: 'Citytouch, Astha, NexusPay & EBL',
    logo: null,
  },
]

const wallets = [
  { id: 'bkash', name: 'bKash', logo: bkashLogo, accent: '#e2136e' },
  { id: 'nagad', name: 'Nagad', logo: nagadLogo, accent: '#f7941d' },
  { id: 'rocket', name: 'Rocket', logo: rocketLogo, accent: '#8c3494' },
  { id: 'upay', name: 'Upay', logo: upayLogo, accent: '#0055a5' },
]

const bdBanks = [
  'BRAC Bank PLC (Astha)',
  'City Bank PLC (Citytouch)',
  'Dutch-Bangla Bank (NexusPay)',
  'Eastern Bank PLC (Skybanking)',
  'Islami Bank Bangladesh (CellFin)',
]

// Form inputs per payment method
const cardForm = reactive({
  number: '',
  holder: '',
  expiry: '',
  cvv: '',
})

const walletForm = reactive({
  number: '',
})

const bankForm = reactive({
  bankName: bdBanks[0],
  holder: '',
  accountNumber: '',
})

const sslForm = reactive({
  channel: 'Visa / Mastercard / MFS',
})

const fieldErrors = reactive({
  card_number: '',
  card_holder: '',
  card_expiry: '',
  card_cvv: '',
  wallet_number: '',
  bank_name: '',
  account_holder: '',
  account_number: '',
})

// Sandbox OTP Verification Modal state
const sandboxModal = reactive({
  open: false,
  transactionReference: '',
  provider: '',
  maskedAccount: '',
  sandboxOtp: '',
  pinRequired: false,
  otpInput: '',
  pinInput: '',
  modalError: '',
})

function clearFieldErrors() {
  Object.keys(fieldErrors).forEach((k) => {
    fieldErrors[k] = ''
  })
  errorMsg.value = ''
}

function selectChannel(chId) {
  selectedChannel.value = chId
  clearFieldErrors()
}

// Card Formatting & Validation Helpers
const rawCardDigits = computed(() => cardForm.number.replace(/\D+/g, ''))

const detectedCardBrand = computed(() => {
  const d = rawCardDigits.value
  if (/^4/.test(d)) return 'VISA'
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'MASTERCARD'
  if (/^3[47]/.test(d)) return 'AMEX'
  return 'CARD'
})

function onCardNumberInput(e) {
  const digits = e.target.value.replace(/\D+/g, '').slice(0, 16)
  cardForm.number = digits.replace(/(\d{4})(?=\d)/g, '$1 ')
  fieldErrors.card_number = ''
}

function onCardExpiryInput(e) {
  let digits = e.target.value.replace(/\D+/g, '').slice(0, 4)
  if (digits.length >= 3) {
    cardForm.expiry = `${digits.slice(0, 2)}/${digits.slice(2)}`
  } else {
    cardForm.expiry = digits
  }
  fieldErrors.card_expiry = ''
}

function onCardCvvInput(e) {
  cardForm.cvv = e.target.value.replace(/\D+/g, '').slice(0, 4)
  fieldErrors.card_cvv = ''
}

function passesLuhn(digits) {
  let sum = 0
  let alt = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (alt) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alt = !alt
  }
  return sum > 0 && sum % 10 === 0
}

function isFutureExpiry(exp) {
  const m = /^(\d{2})\/(\d{2})$/.exec(exp.trim())
  if (!m) return false
  const month = Number(m[1])
  const year = 2000 + Number(m[2])
  if (month < 1 || month > 12) return false
  const now = new Date()
  const cy = now.getFullYear()
  const cm = now.getMonth() + 1
  return year > cy || (year === cy && month >= cm)
}

// Sandbox 1-Click Test Helpers
function fillTestCard(brand = 'visa') {
  clearFieldErrors()
  cardForm.number = brand === 'mc' ? '5555 5555 5555 4444' : '4242 4242 4242 4242'
  cardForm.holder = (booking.value?.customer_name || 'TANVIR HOSSAIN').toUpperCase()
  cardForm.expiry = '12/29'
  cardForm.cvv = '424'
}

function fillTestWallet() {
  clearFieldErrors()
  walletForm.number = '01700000000'
}

function fillTestBank() {
  clearFieldErrors()
  bankForm.holder = booking.value?.customer_name || 'Tanvir Hossain'
  bankForm.accountNumber = '150248992014'
}

const effectivePaymentMethod = computed(() => {
  if (selectedChannel.value === 'mfs') return selectedWallet.value
  return selectedChannel.value
})

const payButtonLabel = computed(() => {
  const amt = Number(booking.value?.total_amount || 0).toLocaleString()
  if (selectedChannel.value === 'card') return `Pay ৳${amt} via ${detectedCardBrand.value === 'CARD' ? 'Card' : detectedCardBrand.value}`
  if (selectedChannel.value === 'mfs') {
    const w = wallets.find((x) => x.id === selectedWallet.value)
    return `Pay ৳${amt} with ${w?.name || 'Wallet'}`
  }
  if (selectedChannel.value === 'sslcommerz') return `Pay ৳${amt} via SSLCommerz Sandbox`
  return `Pay ৳${amt} via Bank Transfer`
})

function validateActiveMethod() {
  clearFieldErrors()
  let ok = true

  if (selectedChannel.value === 'card') {
    const digits = rawCardDigits.value
    if (digits.length < 13 || digits.length > 19 || !passesLuhn(digits)) {
      fieldErrors.card_number = 'Enter a valid card number (or click "Fill Test Visa" above).'
      ok = false
    }
    if (!cardForm.holder.trim() || cardForm.holder.trim().length < 2) {
      fieldErrors.card_holder = 'Enter the cardholder name.'
      ok = false
    }
    if (!isFutureExpiry(cardForm.expiry)) {
      fieldErrors.card_expiry = 'Enter a valid future MM/YY date.'
      ok = false
    }
    if (cardForm.cvv.length < 3) {
      fieldErrors.card_cvv = 'Enter 3 or 4-digit CVV.'
      ok = false
    }
  } else if (selectedChannel.value === 'mfs') {
    const clean = walletForm.number.replace(/[\s\-]+/g, '')
    if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(clean)) {
      fieldErrors.wallet_number = 'Enter a valid 11-digit BD mobile wallet number (e.g. 01700000000).'
      ok = false
    }
  } else if (selectedChannel.value === 'bank') {
    if (!bankForm.holder.trim() || bankForm.holder.trim().length < 2) {
      fieldErrors.account_holder = 'Enter the account holder name.'
      ok = false
    }
    if (bankForm.accountNumber.replace(/\s+/g, '').length < 6) {
      fieldErrors.account_number = 'Enter a valid account/reference number (min 6 chars).'
      ok = false
    }
  }

  return ok
}

async function loadBooking() {
  loading.value = true
  errorMsg.value = ''
  try {
    const refCode = String(route.query.ref || '')
    const res = await bookingService.getBooking(route.params.bookingId, refCode)
    booking.value = res.data?.data || res.data || res

    if (booking.value?.customer_name) {
      cardForm.holder = booking.value.customer_name.toUpperCase()
      bankForm.holder = booking.value.customer_name
    }
    if (booking.value?.customer_phone) {
      const clean = booking.value.customer_phone.replace(/[\s\-()]/g, '')
      if (/^(?:\+?880|0)1[3-9]\d{8}$/.test(clean)) {
        walletForm.number = clean.replace(/^\+?88/, '')
      }
    }
    if (route.query.gateway === 'fail') {
      errorMsg.value = 'Gateway transaction was declined. You can retry below.'
    } else if (route.query.gateway === 'cancel') {
      errorMsg.value = 'Payment was cancelled. Your booking hold is still active.'
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Failed to load booking details for payment.'
  } finally {
    loading.value = false
  }
}

const facilityInfo = computed(() => booking.value?.parking_facility || booking.value?.parkingFacility || {})
const vehicleInfo = computed(() => booking.value?.vehicle_type || booking.value?.vehicleType || {})
const durationHours = computed(() => {
  if (!booking.value?.duration_minutes) return 1
  return Math.ceil(Number(booking.value.duration_minutes) / 60)
})

async function handleInitiatePayment() {
  if (!booking.value || isInitiating.value) return
  if (!validateActiveMethod()) return

  isInitiating.value = true
  errorMsg.value = ''

  try {
    const payload = {
      booking_id: booking.value.id || Number(route.params.bookingId),
      payment_method: effectivePaymentMethod.value,
      require_otp: true,
    }

    if (selectedChannel.value === 'card') {
      payload.card_number = rawCardDigits.value
      payload.card_holder = cardForm.holder.trim()
      payload.card_expiry = cardForm.expiry.trim()
      payload.card_cvv = cardForm.cvv
    } else if (selectedChannel.value === 'mfs') {
      payload.wallet_number = walletForm.number.trim()
    } else if (selectedChannel.value === 'bank') {
      payload.bank_name = bankForm.bankName
      payload.account_holder = bankForm.holder.trim()
      payload.account_number = bankForm.accountNumber.trim()
    } else if (selectedChannel.value === 'sslcommerz') {
      payload.ssl_channel = sslForm.channel
    }

    const initRes = await paymentService.initiatePayment(payload)
    const data = initRes.data || initRes

    // If external hosted SSLCommerz URL is returned, redirect browser directly
    if (data.redirect_url) {
      window.location.href = data.redirect_url
      return
    }

    // Open Step 2: Interactive Sandbox OTP (+ Wallet PIN) Gateway Verification Modal
    sandboxModal.transactionReference = data.transaction_reference
    sandboxModal.provider = String(data.provider || effectivePaymentMethod.value).toUpperCase()
    sandboxModal.maskedAccount = data.masked_account || 'SANDBOX ACCOUNT'
    sandboxModal.sandboxOtp = String(data.sandbox_otp || '123456')
    sandboxModal.pinRequired = Boolean(data.pin_required)
    sandboxModal.otpInput = ''
    sandboxModal.pinInput = ''
    sandboxModal.modalError = ''
    sandboxModal.open = true
  } catch (err) {
    const errs = err.response?.data?.errors
    if (errs) {
      Object.keys(errs).forEach((k) => {
        if (k in fieldErrors) fieldErrors[k] = errs[k][0]
      })
    }
    errorMsg.value = err.response?.data?.message || 'Unable to initiate sandbox payment. Check your details.'
  } finally {
    isInitiating.value = false
  }
}

function autofillSandboxCredentials() {
  sandboxModal.otpInput = sandboxModal.sandboxOtp || '123456'
  if (sandboxModal.pinRequired && !sandboxModal.pinInput) {
    sandboxModal.pinInput = '1212'
  }
  sandboxModal.modalError = ''
}

async function submitSandboxVerification(outcome = 'success') {
  if (isVerifying.value) return
  sandboxModal.modalError = ''

  if (outcome === 'success') {
    if (!sandboxModal.otpInput.trim()) {
      sandboxModal.modalError = 'Enter the 6-digit Sandbox OTP code (or click Auto-fill).'
      return
    }
    if (sandboxModal.pinRequired && !/^\d{4,5}$/.test(sandboxModal.pinInput.trim())) {
      sandboxModal.modalError = 'Enter a 4 or 5-digit Sandbox Wallet PIN (e.g. 1212).'
      return
    }
  }

  isVerifying.value = true
  try {
    await paymentService.verifyPayment({
      transaction_reference: sandboxModal.transactionReference,
      status: outcome,
      otp_code: sandboxModal.otpInput.trim(),
      wallet_pin: sandboxModal.pinRequired ? sandboxModal.pinInput.trim() : undefined,
    })

    sandboxModal.open = false
    const refCode = booking.value?.booking_reference || route.query.ref || ''
    const refQuery = refCode ? `?ref=${encodeURIComponent(refCode)}` : ''
    router.push(`/booking/${booking.value.id || route.params.bookingId}/confirmation${refQuery}`)
  } catch (err) {
    const msg =
      err.response?.data?.errors?.otp_code?.[0] ||
      err.response?.data?.errors?.wallet_pin?.[0] ||
      err.response?.data?.message ||
      'Payment verification failed.'

    if (outcome !== 'success') {
      sandboxModal.open = false
      errorMsg.value = msg
    } else {
      sandboxModal.modalError = msg
    }
  } finally {
    isVerifying.value = false
  }
}

onMounted(loadBooking)
</script>

<template>
  <main class="pm-page">
    <div class="pm-wrap">
      <CheckoutProgress :current-step="3" />

      <header class="pm-head">
        <div class="pm-head-top">
          <span class="pm-eyebrow">STEP 03 · SANDBOX PAYMENT GATEWAY</span>
          <span class="pm-sandbox-pill">SANDBOX TEST ENVIRONMENT</span>
        </div>
        <h1>Complete Your Payment</h1>
        <p>Select a payment method, enter the required credentials, and verify via Sandbox OTP.</p>
      </header>

      <div v-if="loading" class="pm-loading">
        <div class="pm-spinner"></div>
        <p>Loading reservation and payment gateway…</p>
      </div>

      <div v-else-if="errorMsg && !booking" class="pm-error-banner" role="alert">
        {{ errorMsg }}
      </div>

      <div v-else-if="booking" class="pm-grid">
        <!-- LEFT COLUMN: PAYMENT CHANNELS + CREDENTIALS -->
        <section class="pm-main">
          <!-- 1. Method Selector Grid -->
          <div class="pm-card">
            <div class="pm-section-head">
              <h2>1. Select Payment Method</h2>
              <span>All transactions run in safe Sandbox mode</span>
            </div>

            <div class="pm-channel-grid" role="radiogroup" aria-label="Payment method">
              <button
                v-for="ch in channels"
                :key="ch.id"
                type="button"
                role="radio"
                :aria-checked="selectedChannel === ch.id"
                class="pm-channel-tile"
                :class="{ 'is-active': selectedChannel === ch.id }"
                @click="selectChannel(ch.id)"
              >
                <div class="pm-channel-top">
                  <div class="pm-channel-radio">
                    <span v-if="selectedChannel === ch.id" class="pm-radio-dot"></span>
                  </div>
                  <div v-if="ch.logo" class="pm-logo-pill">
                    <img :src="ch.logo" :alt="ch.title" />
                  </div>
                  <div v-else class="pm-bank-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polygon points="12 2 2 7 22 7 12 2" />
                      <line x1="6" y1="10" x2="6" y2="17" />
                      <line x1="10" y1="10" x2="10" y2="17" />
                      <line x1="14" y1="10" x2="14" y2="17" />
                      <line x1="18" y1="10" x2="18" y2="17" />
                      <line x1="2" y1="20" x2="22" y2="20" />
                    </svg>
                  </div>
                </div>
                <div class="pm-channel-copy">
                  <strong>{{ ch.title }}</strong>
                  <small>{{ ch.sub }}</small>
                </div>
              </button>
            </div>
          </div>

          <!-- 2. Method-Specific Input Form -->
          <div class="pm-card">
            <!-- A. CARD FORM -->
            <template v-if="selectedChannel === 'card'">
              <div class="pm-form-header">
                <div>
                  <h2>2. Enter Card Details</h2>
                  <p>Supports Visa, Mastercard, and American Express with 3D Secure 2.0 OTP.</p>
                </div>
                <div class="pm-quickfill-group">
                  <button type="button" class="pm-fill-btn" @click="fillTestCard('visa')">Fill Test Visa</button>
                  <button type="button" class="pm-fill-btn" @click="fillTestCard('mc')">Fill Mastercard</button>
                </div>
              </div>

              <!-- Live Card Preview Strip -->
              <div class="pm-card-preview">
                <div class="pm-card-preview-top">
                  <span class="pm-chip-icon"></span>
                  <strong class="pm-brand-tag">{{ detectedCardBrand }}</strong>
                </div>
                <div class="pm-card-preview-num">
                  {{ cardForm.number || '•••• •••• •••• ••••' }}
                </div>
                <div class="pm-card-preview-bottom">
                  <div>
                    <small>CARDHOLDER</small>
                    <span>{{ cardForm.holder || 'YOUR NAME' }}</span>
                  </div>
                  <div>
                    <small>EXPIRES</small>
                    <span>{{ cardForm.expiry || 'MM/YY' }}</span>
                  </div>
                </div>
              </div>

              <div class="pm-fields">
                <div class="pm-field">
                  <label for="cardNumber">Card Number <span>*</span></label>
                  <div class="pm-input-wrap">
                    <input
                      id="cardNumber"
                      :value="cardForm.number"
                      type="text"
                      inputmode="numeric"
                      autocomplete="cc-number"
                      placeholder="4242 4242 4242 4242"
                      class="pm-input pm-mono"
                      :class="{ 'has-error': fieldErrors.card_number }"
                      @input="onCardNumberInput"
                    />
                    <span class="pm-inline-brand">{{ detectedCardBrand }}</span>
                  </div>
                  <small v-if="fieldErrors.card_number" class="pm-err">{{ fieldErrors.card_number }}</small>
                </div>

                <div class="pm-field">
                  <label for="cardHolder">Cardholder Name <span>*</span></label>
                  <input
                    id="cardHolder"
                    v-model="cardForm.holder"
                    type="text"
                    autocomplete="cc-name"
                    placeholder="NAME ON CARD"
                    class="pm-input pm-upper"
                    :class="{ 'has-error': fieldErrors.card_holder }"
                    @input="fieldErrors.card_holder = ''"
                  />
                  <small v-if="fieldErrors.card_holder" class="pm-err">{{ fieldErrors.card_holder }}</small>
                </div>

                <div class="pm-fields-2col">
                  <div class="pm-field">
                    <label for="cardExpiry">Expiry Date (MM/YY) <span>*</span></label>
                    <input
                      id="cardExpiry"
                      :value="cardForm.expiry"
                      type="text"
                      inputmode="numeric"
                      autocomplete="cc-exp"
                      placeholder="12/29"
                      class="pm-input pm-mono"
                      :class="{ 'has-error': fieldErrors.card_expiry }"
                      @input="onCardExpiryInput"
                    />
                    <small v-if="fieldErrors.card_expiry" class="pm-err">{{ fieldErrors.card_expiry }}</small>
                  </div>

                  <div class="pm-field">
                    <label for="cardCvv">CVV / CVC <span>*</span></label>
                    <input
                      id="cardCvv"
                      :value="cardForm.cvv"
                      type="password"
                      inputmode="numeric"
                      autocomplete="cc-csc"
                      placeholder="•••"
                      maxlength="4"
                      class="pm-input pm-mono"
                      :class="{ 'has-error': fieldErrors.card_cvv }"
                      @input="onCardCvvInput"
                    />
                    <small v-if="fieldErrors.card_cvv" class="pm-err">{{ fieldErrors.card_cvv }}</small>
                  </div>
                </div>
              </div>
            </template>

            <!-- B. MOBILE BANKING (MFS) FORM -->
            <template v-else-if="selectedChannel === 'mfs'">
              <div class="pm-form-header">
                <div>
                  <h2>2. Choose Mobile Wallet &amp; Number</h2>
                  <p>Tokenized Sandbox checkout with OTP &amp; Wallet PIN verification.</p>
                </div>
                <button type="button" class="pm-fill-btn" @click="fillTestWallet">Fill Test Wallet</button>
              </div>

              <div class="pm-wallet-grid">
                <button
                  v-for="w in wallets"
                  :key="w.id"
                  type="button"
                  class="pm-wallet-btn"
                  :class="{ 'is-active': selectedWallet === w.id }"
                  @click="selectedWallet = w.id; clearFieldErrors()"
                >
                  <div class="pm-wallet-logo">
                    <img :src="w.logo" :alt="w.name" />
                  </div>
                  <strong>{{ w.name }}</strong>
                </button>
              </div>

              <div class="pm-fields">
                <div class="pm-field">
                  <label for="walletNumber">{{ wallets.find(w => w.id === selectedWallet)?.name }} Account Number <span>*</span></label>
                  <input
                    id="walletNumber"
                    v-model="walletForm.number"
                    type="tel"
                    inputmode="tel"
                    placeholder="01700000000"
                    class="pm-input pm-mono"
                    :class="{ 'has-error': fieldErrors.wallet_number }"
                    @input="fieldErrors.wallet_number = ''"
                  />
                  <small v-if="fieldErrors.wallet_number" class="pm-err">{{ fieldErrors.wallet_number }}</small>
                  <small v-else class="pm-hint">Step 1: Enter wallet number → Step 2: Verify Sandbox OTP &amp; PIN.</small>
                </div>
              </div>
            </template>

            <!-- C. SSLCOMMERZ SANDBOX -->
            <template v-else-if="selectedChannel === 'sslcommerz'">
              <div class="pm-form-header">
                <div>
                  <h2>2. SSLCommerz Sandbox Switch</h2>
                  <p>Unified Bangladeshi payment switch for Cards, Mobile Wallets, and Net Banking.</p>
                </div>
              </div>

              <div class="pm-fields">
                <div class="pm-field">
                  <label for="sslChannel">Preferred Gateway Channel</label>
                  <select id="sslChannel" v-model="sslForm.channel" class="pm-input">
                    <option value="Visa / Mastercard / MFS">All Channels (Cards + MFS + Net Banking)</option>
                    <option value="Local & International Cards">Local &amp; International Cards (3DS)</option>
                    <option value="Mobile Banking (bKash / Nagad)">Mobile Banking (bKash / Nagad / Rocket)</option>
                    <option value="Internet Banking">Internet Banking (BD Commercial Banks)</option>
                  </select>
                </div>

                <div class="pm-info-note">
                  <strong>Payer Profile:</strong> {{ booking.customer_name }} ({{ booking.customer_phone }}) — Clicking Pay initiates an SSLCommerz Sandbox transaction and prompts for 6-digit OTP verification.
                </div>
              </div>
            </template>

            <!-- D. BANK TRANSFER -->
            <template v-else>
              <div class="pm-form-header">
                <div>
                  <h2>2. Direct Bank / Net-Banking Details</h2>
                  <p>Authorize payment from your internet banking account via Sandbox OTP.</p>
                </div>
                <button type="button" class="pm-fill-btn" @click="fillTestBank">Fill Test Account</button>
              </div>

              <div class="pm-fields">
                <div class="pm-field">
                  <label for="bankSelect">Select Bank <span>*</span></label>
                  <select id="bankSelect" v-model="bankForm.bankName" class="pm-input">
                    <option v-for="b in bdBanks" :key="b" :value="b">{{ b }}</option>
                  </select>
                </div>

                <div class="pm-fields-2col">
                  <div class="pm-field">
                    <label for="bankHolder">Account Holder Name <span>*</span></label>
                    <input
                      id="bankHolder"
                      v-model="bankForm.holder"
                      type="text"
                      placeholder="Account holder name"
                      class="pm-input"
                      :class="{ 'has-error': fieldErrors.account_holder }"
                      @input="fieldErrors.account_holder = ''"
                    />
                    <small v-if="fieldErrors.account_holder" class="pm-err">{{ fieldErrors.account_holder }}</small>
                  </div>

                  <div class="pm-field">
                    <label for="bankAccNo">Account / Reference No. <span>*</span></label>
                    <input
                      id="bankAccNo"
                      v-model="bankForm.accountNumber"
                      type="text"
                      placeholder="150248992014"
                      class="pm-input pm-mono"
                      :class="{ 'has-error': fieldErrors.account_number }"
                      @input="fieldErrors.account_number = ''"
                    />
                    <small v-if="fieldErrors.account_number" class="pm-err">{{ fieldErrors.account_number }}</small>
                  </div>
                </div>
              </div>
            </template>

            <div v-if="errorMsg" class="pm-error-banner pm-mt" role="alert">
              {{ errorMsg }}
            </div>

            <div class="pm-security-strip">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
              <span>256-bit TLS encrypted checkout. Full card numbers, CVV, and PINs are never stored in the database.</span>
            </div>
          </div>
        </section>

        <!-- RIGHT COLUMN: STICKY RESERVATION SUMMARY -->
        <aside class="pm-side">
          <div class="pm-card pm-summary">
            <div class="pm-summary-facility">
              <span class="pm-ref-tag">{{ booking.booking_reference }}</span>
              <h3>{{ facilityInfo.name || 'Selected Parking Facility' }}</h3>
              <p>{{ facilityInfo.address_text || facilityInfo.location?.name || 'Dhaka, Bangladesh' }}</p>
            </div>

            <dl class="pm-kv">
              <div>
                <dt>Vehicle</dt>
                <dd>{{ vehicleInfo.name || 'Car / Sedan' }}</dd>
              </div>
              <div v-if="booking.vehicle_plate_number">
                <dt>Plate Number</dt>
                <dd class="pm-mono">{{ booking.vehicle_plate_number }}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{{ durationHours }} {{ durationHours === 1 ? 'Hour' : 'Hours' }}</dd>
              </div>
              <div>
                <dt>Rate</dt>
                <dd class="pm-mono">৳{{ Number(booking.unit_rate).toLocaleString() }} / hr</dd>
              </div>
              <div>
                <dt>Parking Charge</dt>
                <dd class="pm-mono">৳{{ Number(booking.base_amount).toLocaleString() }}</dd>
              </div>
              <div>
                <dt>Gateway Fee</dt>
                <dd class="pm-mono">৳0</dd>
              </div>
            </dl>

            <div class="pm-total-row">
              <span>Total Payable</span>
              <strong class="pm-mono">৳{{ Number(booking.total_amount).toLocaleString() }}</strong>
            </div>

            <button
              type="button"
              class="pm-pay-btn"
              :disabled="isInitiating"
              @click="handleInitiatePayment"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{{ isInitiating ? 'Connecting to Sandbox…' : payButtonLabel }}</span>
            </button>
          </div>
        </aside>
      </div>
    </div>

    <!-- STEP 2 MODAL: INTERACTIVE SANDBOX OTP / 3DS / MFS AUTHORIZATION -->
    <div v-if="sandboxModal.open" class="pm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sbxModalTitle">
      <div class="pm-modal">
        <div class="pm-modal-head">
          <div>
            <span class="pm-sandbox-pill">SANDBOX GATEWAY VERIFICATION</span>
            <h3 id="sbxModalTitle">{{ sandboxModal.provider }} Authorization</h3>
          </div>
          <button type="button" class="pm-modal-close" aria-label="Close" @click="submitSandboxVerification('cancelled')">✕</button>
        </div>

        <dl class="pm-modal-summary">
          <div>
            <dt>Merchant</dt>
            <dd>Parkly Technologies BD</dd>
          </div>
          <div>
            <dt>Transaction Ref</dt>
            <dd class="pm-mono">{{ sandboxModal.transactionReference }}</dd>
          </div>
          <div>
            <dt>Account</dt>
            <dd class="pm-mono">{{ sandboxModal.maskedAccount }}</dd>
          </div>
          <div>
            <dt>Amount</dt>
            <dd class="pm-mono pm-amount-em">৳{{ Number(booking?.total_amount || 0).toLocaleString() }}</dd>
          </div>
        </dl>

        <div class="pm-otp-helper">
          <div>
            <small>SANDBOX TEST CREDENTIALS</small>
            <strong>OTP: <span class="pm-mono">{{ sandboxModal.sandboxOtp }}</span><template v-if="sandboxModal.pinRequired"> · PIN: <span class="pm-mono">1212</span></template></strong>
          </div>
          <button type="button" class="pm-fill-btn" @click="autofillSandboxCredentials">Auto-fill Code</button>
        </div>

        <form class="pm-modal-form" @submit.prevent="submitSandboxVerification('success')">
          <div class="pm-field">
            <label for="sbxOtpInput">6-Digit Verification OTP <span>*</span></label>
            <input
              id="sbxOtpInput"
              v-model="sandboxModal.otpInput"
              type="text"
              inputmode="numeric"
              maxlength="6"
              placeholder="Enter 6-digit OTP"
              class="pm-input pm-otp-input pm-mono"
              @input="sandboxModal.modalError = ''"
            />
          </div>

          <div v-if="sandboxModal.pinRequired" class="pm-field">
            <label for="sbxPinInput">Sandbox Wallet PIN (4–5 digits) <span>*</span></label>
            <input
              id="sbxPinInput"
              v-model="sandboxModal.pinInput"
              type="password"
              inputmode="numeric"
              maxlength="5"
              placeholder="e.g. 1212"
              class="pm-input pm-otp-input pm-mono"
              @input="sandboxModal.modalError = ''"
            />
          </div>

          <p v-if="sandboxModal.modalError" class="pm-err" role="alert">{{ sandboxModal.modalError }}</p>

          <button type="submit" class="pm-pay-btn" :disabled="isVerifying">
            {{ isVerifying ? 'Authorizing Transaction…' : `Confirm & Pay ৳${Number(booking?.total_amount || 0).toLocaleString()}` }}
          </button>

          <div class="pm-modal-subactions">
            <button type="button" class="pm-sub-btn pm-sub-btn--danger" :disabled="isVerifying" @click="submitSandboxVerification('failed')">
              Simulate Failed Payment
            </button>
            <button type="button" class="pm-sub-btn" :disabled="isVerifying" @click="submitSandboxVerification('cancelled')">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  </main>
</template>

<style scoped>
.pm-page {
  min-height: 100vh;
  padding: 28px 20px 72px;
  color: var(--color-text, #0f1f1b);
}

.pm-wrap {
  max-width: 1120px;
  margin: 0 auto;
}

.pm-head {
  margin-bottom: 22px;
}

.pm-head-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 6px;
}

.pm-eyebrow {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: var(--color-primary, #0e7a66);
}

.pm-sandbox-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  background: rgba(245, 158, 11, 0.16);
  color: #b45309;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

[data-theme='dark'] .pm-sandbox-pill {
  color: #fcd34d;
}

.pm-head h1 {
  margin: 0 0 6px;
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.02em;
}

.pm-head p {
  margin: 0;
  font-size: 14px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-loading {
  padding: 72px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid var(--color-border, #e3ebe8);
  border-top-color: var(--color-primary, #0e7a66);
  border-radius: 50%;
  animation: pmspin 0.8s linear infinite;
}

@keyframes pmspin {
  to { transform: rotate(360deg); }
}

.pm-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 20px;
  align-items: start;
}

.pm-main {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.pm-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: var(--card-radius);
  padding: 22px;
  box-shadow: var(--card-shadow);
  border-block-start: 3px solid var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.pm-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.pm-section-head h2,
.pm-form-header h2 {
  margin: 0;
  font-size: 16.5px;
  font-weight: 800;
}

.pm-section-head span {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-channel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.pm-channel-tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border: 1.5px solid var(--color-border, #e3ebe8);
  border-radius: 13px;
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f1f1b);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.pm-channel-tile:hover {
  border-color: var(--color-primary, #0e7a66);
}

.pm-channel-tile.is-active {
  border-color: var(--color-primary, #0e7a66);
  background: var(--color-surface-subtle, #f0faf6);
  box-shadow: 0 0 0 1px var(--color-primary, #0e7a66);
}

.pm-channel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.pm-channel-radio {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.5px solid var(--color-border, #cbd5e1);
  display: grid;
  place-items: center;
}

.pm-channel-tile.is-active .pm-channel-radio {
  border-color: var(--color-primary, #0e7a66);
}

.pm-radio-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--color-primary, #0e7a66);
}

.pm-logo-pill {
  height: 30px;
  padding: 3px 8px;
  border-radius: 7px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pm-logo-pill img {
  max-height: 22px;
  max-width: 84px;
  object-fit: contain;
}

.pm-bank-icon {
  width: 32px;
  height: 30px;
  border-radius: 7px;
  background: var(--color-surface-subtle, #f0faf6);
  color: var(--color-primary, #0e7a66);
  display: grid;
  place-items: center;
}

.pm-channel-copy {
  display: grid;
  gap: 2px;
}

.pm-channel-copy strong {
  font-size: 14px;
}

.pm-channel-copy small {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

/* Form header & quick-fill */
.pm-form-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-border, #e3ebe8);
}

.pm-form-header p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-quickfill-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pm-fill-btn {
  height: 32px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--color-primary, #0e7a66);
  background: var(--color-surface-subtle, #f0faf6);
  color: var(--color-primary, #0e7a66);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.pm-fill-btn:hover {
  filter: brightness(0.97);
}

/* Live Visual Card Preview */
.pm-card-preview {
  margin-bottom: 18px;
  padding: 18px 20px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0a4d42, #063b33);
  color: #ffffff;
  display: grid;
  gap: 14px;
}

.pm-card-preview-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pm-chip-icon {
  width: 34px;
  height: 24px;
  border-radius: 5px;
  background: linear-gradient(135deg, #fbbf24, #d97706);
}

.pm-brand-tag {
  font-size: 13px;
  letter-spacing: 0.1em;
  color: #7be8c4;
}

.pm-card-preview-num {
  font-size: clamp(17px, 2.2vw, 21px);
  font-weight: 750;
  letter-spacing: 0.12em;
  font-variant-numeric: tabular-nums;
}

.pm-card-preview-bottom {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.pm-card-preview-bottom small {
  display: block;
  font-size: 9.5px;
  letter-spacing: 0.1em;
  opacity: 0.72;
}

.pm-card-preview-bottom span {
  font-size: 13px;
  font-weight: 700;
}

/* Wallet Tiles */
.pm-wallet-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.pm-wallet-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 10px;
  border-radius: 12px;
  border: 1.5px solid var(--color-border, #e3ebe8);
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f1f1b);
  cursor: pointer;
}

.pm-wallet-btn.is-active {
  border-color: var(--color-primary, #0e7a66);
  background: var(--color-surface-subtle, #f0faf6);
  box-shadow: 0 0 0 1px var(--color-primary, #0e7a66);
}

.pm-wallet-logo {
  width: 100%;
  height: 36px;
  border-radius: 7px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  padding: 4px 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.pm-wallet-logo img {
  max-height: 26px;
  max-width: 100%;
  object-fit: contain;
}

.pm-wallet-btn strong {
  font-size: 12.5px;
}

/* Inputs */
.pm-fields {
  display: grid;
  gap: 14px;
}

.pm-fields-2col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.pm-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.pm-field label {
  font-size: 12.5px;
  font-weight: 650;
}

.pm-field label span {
  color: #dc2626;
}

.pm-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.pm-input {
  width: 100%;
  height: 44px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f1f1b);
  font-size: 14px;
  box-sizing: border-box;
}

.pm-input-wrap .pm-input {
  padding-right: 92px;
}

.pm-inline-brand {
  position: absolute;
  right: 10px;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 800;
  background: var(--color-surface-subtle, #f0faf6);
  color: var(--color-primary, #0e7a66);
}

.pm-input:focus {
  outline: none;
  border-color: var(--color-primary, #0e7a66);
  box-shadow: 0 0 0 3px rgba(14, 122, 102, 0.15);
}

.pm-input.has-error {
  border-color: #dc2626;
}

.pm-err {
  font-size: 12px;
  color: #dc2626;
  margin: 0;
}

.pm-hint {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-info-note {
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--color-surface-subtle, #f0faf6);
  border: 1px solid var(--color-border, #e3ebe8);
  font-size: 13px;
  line-height: 1.5;
}

.pm-security-strip {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-security-strip svg {
  color: var(--color-primary, #0e7a66);
  flex-shrink: 0;
}

/* Right Summary */
.pm-summary {
  position: sticky;
  top: 96px;
}

.pm-summary-facility {
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--color-border, #e3ebe8);
}

.pm-ref-tag {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 750;
  background: var(--color-surface-subtle, #f0faf6);
  color: var(--color-primary, #0e7a66);
  margin-bottom: 6px;
}

.pm-summary-facility h3 {
  margin: 0 0 4px;
  font-size: 17px;
  font-weight: 800;
}

.pm-summary-facility p {
  margin: 0;
  font-size: 12.5px;
  color: var(--color-text-muted, #5b6b66);
}

.pm-kv {
  margin: 0;
  display: grid;
  gap: 10px;
}

.pm-kv > div {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13.5px;
}

.pm-kv dt {
  color: var(--color-text-muted, #5b6b66);
}

.pm-kv dd {
  margin: 0;
  font-weight: 650;
  text-align: right;
}

.pm-total-row {
  margin: 16px 0;
  padding-top: 14px;
  border-top: 1px solid var(--color-border, #e3ebe8);
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.pm-total-row span {
  font-size: 14.5px;
  font-weight: 750;
}

.pm-total-row strong {
  font-size: 26px;
  font-weight: 800;
  color: var(--color-primary, #0e7a66);
}

.pm-pay-btn {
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

[data-theme='dark'] .pm-pay-btn {
  color: #063b33;
}

.pm-pay-btn:hover:not(:disabled) {
  filter: brightness(1.06);
}

.pm-pay-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pm-error-banner {
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.3);
  color: #dc2626;
  font-size: 13.5px;
  font-weight: 600;
}

.pm-mt {
  margin-top: 14px;
}

.pm-mono {
  font-variant-numeric: tabular-nums;
}

.pm-upper {
  text-transform: uppercase;
}

/* Sandbox OTP Modal */
.pm-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(6, 25, 22, 0.65);
  display: grid;
  place-items: center;
  padding: 16px;
}

.pm-modal {
  width: 100%;
  max-width: 440px;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: 18px;
  padding: 22px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.28);
}

.pm-modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.pm-modal-head h3 {
  margin: 6px 0 0;
  font-size: 18px;
  font-weight: 800;
}

.pm-modal-close {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: transparent;
  color: var(--color-text-muted, #5b6b66);
  cursor: pointer;
}

.pm-modal-summary {
  margin: 0 0 14px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--color-surface-subtle, #f0faf6);
  border: 1px solid var(--color-border, #e3ebe8);
  display: grid;
  gap: 8px;
}

.pm-modal-summary > div {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.pm-modal-summary dt {
  color: var(--color-text-muted, #5b6b66);
}

.pm-modal-summary dd {
  margin: 0;
  font-weight: 700;
}

.pm-amount-em {
  color: var(--color-primary, #0e7a66);
  font-size: 15px;
}

.pm-otp-helper {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px dashed var(--color-primary, #0e7a66);
  background: var(--color-surface-subtle, #f0faf6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.pm-otp-helper small {
  display: block;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--color-text-muted, #5b6b66);
}

.pm-otp-helper strong {
  font-size: 13.5px;
  color: var(--color-text, #0f1f1b);
}

.pm-modal-form {
  display: grid;
  gap: 14px;
}

.pm-otp-input {
  text-align: center;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.22em;
}

.pm-modal-subactions {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.pm-sub-btn {
  flex: 1;
  height: 36px;
  border-radius: 9px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: transparent;
  color: var(--color-text-muted, #5b6b66);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.pm-sub-btn--danger {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.3);
}

@media (max-width: 960px) {
  .pm-grid {
    grid-template-columns: 1fr;
  }
  .pm-summary {
    position: static;
  }
}

@media (max-width: 640px) {
  .pm-channel-grid,
  .pm-fields-2col {
    grid-template-columns: 1fr;
  }
  .pm-wallet-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 960px) {
  .pm-page { padding: 18px clamp(12px, 4vw, 24px) 48px; }
  .pm-wrap { width: 100%; min-width: 0; }
  .pm-wrap :is(section, article, form, fieldset, aside) { min-width: 0; }
  .pm-wrap :is(input, select, textarea, button) { max-width: 100%; }
  .pm-wrap :is(h1, h2, h3, p, strong) { overflow-wrap: anywhere; }
}
@media (max-width: 600px) {
  .pm-card { padding: 18px 16px; border-radius: 18px; }
  .pm-wrap :is(.booking-summary-card, .summary-card) { position: static; width: 100%; }
}
</style>
