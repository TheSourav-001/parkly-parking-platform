<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PasswordStrengthBar from '../../components/auth/PasswordStrengthBar.vue'
import PhoneOtpVerificationModal from '../../components/auth/PhoneOtpVerificationModal.vue'
import AppButton from '../../components/common/AppButton.vue'
import AppInput from '../../components/common/AppInput.vue'
import Icon from '../../components/icons/Icon.vue'
import { useTheme } from '../../composables/useTheme'
import { operatorService } from '../../services/operatorService'
import { useAuthStore } from '../../stores/auth'
import { useNotificationsStore } from '../../stores/notifications'

const authStore = useAuthStore()
const notificationsStore = useNotificationsStore()
const { currentTheme, themePreference, setTheme } = useTheme()
const isPreviewMode = operatorService.isPreviewMode()
const isLoading = ref(!isPreviewMode)
const loadError = ref('')
const hasNoAccount = ref(false)
const isSavingProfile = ref(false)
const isSavingPassword = ref(false)
const isSavingNotifPrefs = ref(false)
const profileSuccess = ref('')
const passwordSuccess = ref('')
const notifPrefSuccess = ref('')
const notifPrefError = ref('')

// Avatar state (synced with Navbar & OperatorDashboardLayout via localStorage)
const avatarInput = ref(null)
const avatarPreview = ref('')

// Verification workflows (Email + Phone OTP)
const isSendingEmailVerify = ref(false)
const emailVerifyCooldown = ref(0)
const isInitiatingPhoneVerify = ref(false)
const showPhoneOtpModal = ref(false)
const phoneOtpData = reactive({
  phone: '',
  cooldown: 60,
  devOtp: '',
})
const verificationNotice = reactive({
  type: '',
  message: '',
})

// Multi-channel Notification Preferences
const notifForm = reactive({
  in_app: true,
  email: true,
  sms: true,
})

const previewAccount = {
  id: 'preview-operator',
  name: 'Sample Operator',
  email: 'operator@example.test',
  phone: '+880 1700-000000',
  role: 'operator',
  is_active: true,
  email_verified_at: '2026-01-10T09:00:00Z',
  phone_verified_at: null,
  created_at: '2025-08-15T09:00:00Z',
}

const profileForm = reactive({
  name: '',
  email: '',
  phone: '',
})

const profileErrors = reactive({
  name: '',
  email: '',
  phone: '',
  general: '',
})

const passwordForm = reactive({
  current_password: '',
  password: '',
  password_confirmation: '',
})

const passwordErrors = reactive({
  current_password: '',
  password: '',
  password_confirmation: '',
  general: '',
})

const account = computed(() => isPreviewMode ? previewAccount : authStore.user)

const initials = computed(() => {
  const name = profileForm.name.trim() || account.value?.name || 'OP'
  return name.split(/\s+/).filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase()
})

const displayAvatar = computed(() => avatarPreview.value || account.value?.avatar || '')

function getAvatarStorageKey(user = account.value) {
  const uid = user?.id || user?.email || 'guest'
  return `parkly_profile_avatar_${uid}`
}

function loadSavedAvatar(user = account.value) {
  if (isPreviewMode || !user) {
    avatarPreview.value = ''
    return
  }
  try {
    const saved = localStorage.getItem(getAvatarStorageKey(user))
    avatarPreview.value = saved || ''
  } catch {
    avatarPreview.value = ''
  }
}

function chooseAvatar() {
  if (isPreviewMode) return
  avatarInput.value?.click()
}

function handleAvatarChange(event) {
  if (isPreviewMode) return
  const [file] = event.target.files || []
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => {
    const dataUrl = String(reader.result || '')
    avatarPreview.value = dataUrl
    try {
      localStorage.setItem(getAvatarStorageKey(), dataUrl)
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent('parkly-avatar-updated', { detail: dataUrl }))
    profileSuccess.value = 'Profile photo updated.'
  }
  reader.readAsDataURL(file)
}

function removeAvatar() {
  if (isPreviewMode) return
  avatarPreview.value = ''
  try {
    localStorage.removeItem(getAvatarStorageKey())
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('parkly-avatar-updated', { detail: '' }))
  profileSuccess.value = 'Profile photo removed.'
}

const profileIsDirty = computed(() => Boolean(account.value)
  && (
    profileForm.name.trim() !== (account.value.name || '')
    || profileForm.email.trim() !== (account.value.email || '')
    || profileForm.phone.trim() !== (account.value.phone || '')
  ))

function syncProfileForm(user) {
  profileForm.name = user?.name || ''
  profileForm.email = user?.email || ''
  profileForm.phone = user?.phone || ''
}

function syncNotificationForm() {
  notifForm.in_app = Boolean(notificationsStore.preferences?.in_app ?? true)
  notifForm.email = Boolean(notificationsStore.preferences?.email ?? true)
  notifForm.sms = Boolean(notificationsStore.preferences?.sms ?? true)
}

async function loadProfile() {
  if (isPreviewMode) {
    syncProfileForm(previewAccount)
    loadError.value = ''
    isLoading.value = false
    return
  }

  isLoading.value = true
  loadError.value = ''
  hasNoAccount.value = false
  try {
    const user = await authStore.fetchUser()
    if (!user) {
      hasNoAccount.value = true
      return
    }
    syncProfileForm(user)
    loadSavedAvatar(user)
    await notificationsStore.fetchPreferences()
    syncNotificationForm()
  } catch (error) {
    loadError.value = error.response?.data?.message || error.message || 'Could not load your account information.'
  } finally {
    isLoading.value = false
  }
}

function clearProfileErrors() {
  profileErrors.name = ''
  profileErrors.email = ''
  profileErrors.phone = ''
  profileErrors.general = ''
  profileSuccess.value = ''
}

function validateProfile() {
  clearProfileErrors()
  let valid = true
  const name = profileForm.name.trim()
  const email = profileForm.email.trim()

  if (!name) {
    profileErrors.name = 'Name is required.'
    valid = false
  }
  if (!email) {
    profileErrors.email = 'Email address is required.'
    valid = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    profileErrors.email = 'Enter a valid email address.'
    valid = false
  }
  return valid
}

function applyProfileApiErrors(error) {
  const errors = error.response?.data?.errors
  if (errors) {
    if (errors.name) profileErrors.name = errors.name[0]
    if (errors.email) profileErrors.email = errors.email[0]
    if (errors.phone) profileErrors.phone = errors.phone[0]
  }
  profileErrors.general = error.response?.data?.message
    || error.message
    || 'Unable to update your profile. Please try again.'
}

async function saveProfile() {
  if (isPreviewMode || isSavingProfile.value || !validateProfile()) return

  isSavingProfile.value = true
  try {
    const response = await authStore.updateProfile({
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim() || null,
    })
    syncProfileForm(authStore.user)
    profileSuccess.value = response?.message || 'Profile updated successfully.'
  } catch (error) {
    applyProfileApiErrors(error)
  } finally {
    isSavingProfile.value = false
  }
}

function clearPasswordErrors() {
  passwordErrors.current_password = ''
  passwordErrors.password = ''
  passwordErrors.password_confirmation = ''
  passwordErrors.general = ''
  passwordSuccess.value = ''
}

function validatePassword() {
  clearPasswordErrors()
  let valid = true

  if (!passwordForm.current_password) {
    passwordErrors.current_password = 'Current password is required.'
    valid = false
  }
  if (!passwordForm.password) {
    passwordErrors.password = 'New password is required.'
    valid = false
  } else if (passwordForm.password.length < 8) {
    passwordErrors.password = 'New password must be at least 8 characters.'
    valid = false
  }
  if (!passwordForm.password_confirmation) {
    passwordErrors.password_confirmation = 'Confirm your new password.'
    valid = false
  } else if (passwordForm.password !== passwordForm.password_confirmation) {
    passwordErrors.password_confirmation = 'Passwords do not match.'
    valid = false
  }

  return valid
}

function applyPasswordApiErrors(error) {
  const errors = error.response?.data?.errors
  if (errors) {
    if (errors.current_password) passwordErrors.current_password = errors.current_password[0]
    if (errors.password) passwordErrors.password = errors.password[0]
    if (errors.password_confirmation) passwordErrors.password_confirmation = errors.password_confirmation[0]
  }
  passwordErrors.general = error.response?.data?.message
    || error.message
    || 'Unable to update your password. Please try again.'
}

async function updatePassword() {
  if (isPreviewMode || isSavingPassword.value || !validatePassword()) return

  isSavingPassword.value = true
  try {
    const response = await authStore.updatePassword({
      current_password: passwordForm.current_password,
      password: passwordForm.password,
      password_confirmation: passwordForm.password_confirmation,
    })
    passwordSuccess.value = response?.message || 'Password updated successfully.'
    passwordForm.current_password = ''
    passwordForm.password = ''
    passwordForm.password_confirmation = ''
  } catch (error) {
    applyPasswordApiErrors(error)
  } finally {
    isSavingPassword.value = false
  }
}

function updateTheme(event) {
  const preference = event.target.value
  if (!isPreviewMode && ['light', 'dark', 'system'].includes(preference)) {
    setTheme(preference)
  }
}

async function handleSendEmailVerification() {
  if (isPreviewMode || isSendingEmailVerify.value || emailVerifyCooldown.value > 0) return
  if (account.value?.email_verified_at) {
    verificationNotice.type = 'success'
    verificationNotice.message = 'Your email address is already verified.'
    return
  }
  isSendingEmailVerify.value = true
  verificationNotice.message = ''
  try {
    const res = await authStore.sendEmailVerification()
    verificationNotice.type = 'success'
    verificationNotice.message = res?.message || 'Verification email sent. Check your inbox.'
    emailVerifyCooldown.value = 60
    const cdTimer = setInterval(() => {
      if (emailVerifyCooldown.value > 0) {
        emailVerifyCooldown.value--
      } else {
        clearInterval(cdTimer)
      }
    }, 1000)
  } catch (err) {
    verificationNotice.type = 'error'
    verificationNotice.message = err.response?.data?.message || 'Unable to send verification email.'
  } finally {
    isSendingEmailVerify.value = false
  }
}

async function handlePhoneVerificationAction() {
  if (isPreviewMode || isInitiatingPhoneVerify.value) return
  const inputPhone = profileForm.phone.trim()
  if (!inputPhone) {
    profileErrors.phone = 'Enter your phone number to verify via OTP.'
    nextTick(() => document.getElementById('operator-profile-phone')?.focus())
    return
  }

  const validBDRegex = /^(\+?880|0)?1[3-9]\d{8}$/
  const validGeneralRegex = /^\+?[0-9\s\-()]{8,20}$/
  if (!validBDRegex.test(inputPhone.replace(/[\s\-]/g, '')) && !validGeneralRegex.test(inputPhone)) {
    profileErrors.phone = 'Enter a valid phone number (e.g. +880 1700-000000).'
    nextTick(() => document.getElementById('operator-profile-phone')?.focus())
    return
  }

  profileErrors.phone = ''
  isInitiatingPhoneVerify.value = true
  try {
    if (inputPhone !== (account.value?.phone || '')) {
      await authStore.updateProfile({
        name: profileForm.name.trim() || account.value?.name,
        email: profileForm.email.trim() || account.value?.email,
        phone: inputPhone,
      })
    }
    const data = await authStore.sendPhoneOtp(inputPhone)
    phoneOtpData.phone = data.phone || inputPhone
    phoneOtpData.cooldown = data.cooldown_remaining || 60
    phoneOtpData.devOtp = data.dev_otp || ''
    showPhoneOtpModal.value = true
  } catch (err) {
    profileErrors.phone = err.response?.data?.message || err.message || 'Unable to send OTP code.'
  } finally {
    isInitiatingPhoneVerify.value = false
  }
}

async function onVerifyOtpSubmit(code, onError) {
  try {
    await authStore.verifyPhoneOtp(code)
    showPhoneOtpModal.value = false
    verificationNotice.type = 'success'
    verificationNotice.message = 'Phone number verified successfully.'
    if (account.value?.phone) {
      profileForm.phone = account.value.phone
    }
  } catch (err) {
    onError(err.response?.data?.message || 'Invalid or expired verification code.')
  }
}

async function onResendOtp(callback) {
  try {
    const data = await authStore.sendPhoneOtp(phoneOtpData.phone)
    phoneOtpData.devOtp = data.dev_otp || ''
    callback(data.cooldown_remaining || 60)
  } catch (err) {
    callback(60, err.response?.data?.message || 'Unable to resend verification code.')
  }
}

function onChangeNumberFromModal() {
  showPhoneOtpModal.value = false
  nextTick(() => document.getElementById('operator-profile-phone')?.focus())
}

async function saveNotificationPreferences() {
  if (isPreviewMode || isSavingNotifPrefs.value) return
  isSavingNotifPrefs.value = true
  notifPrefSuccess.value = ''
  notifPrefError.value = ''
  try {
    await notificationsStore.updatePreferences({
      in_app: notifForm.in_app,
      email: notifForm.email,
      sms: notifForm.sms,
    })
    notifPrefSuccess.value = 'Notification channels updated.'
  } catch (err) {
    notifPrefError.value = err.response?.data?.message || 'Could not update notification preferences.'
  } finally {
    isSavingNotifPrefs.value = false
  }
}

function formatDate(value) {
  if (!value) return 'Not provided'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

const activeTab = ref('profile')

const settingsTabs = computed(() => [
  { id: 'profile', label: 'Profile', hint: 'Name, photo & contact', icon: 'user' },
  { id: 'security', label: 'Security', hint: 'Password & sign-in', icon: 'shield' },
  { id: 'notifications', label: 'Notifications', hint: 'In-app, email & SMS', icon: 'bell' },
  { id: 'workspace', label: 'Workspace', hint: 'Facilities & driver mode', icon: 'building' },
  { id: 'appearance', label: 'Appearance', hint: 'Light, dark or system', icon: 'settings' },
].map(tab => ({
  ...tab,
  badge: tab.id === 'profile' && account.value && (!account.value.email_verified_at || !account.value.phone_verified_at)
    ? 'Verify'
    : '',
})))

const notificationChannels = [
  { key: 'in_app', label: 'In-app alerts', hint: 'Bell alerts in the operator console and Parkly navbar.', icon: 'bell' },
  { key: 'email', label: 'Email', hint: 'Booking summaries, cancellations, payments and facility notices.', icon: 'info' },
  { key: 'sms', label: 'SMS', hint: 'Urgent bookings and low-slot warnings to your verified phone.', icon: 'alert' },
]

const workspaceLinks = computed(() => [
  { to: '/operator/facilities', label: 'My Facilities', hint: 'Names, addresses, contact and status', icon: 'building' },
  { to: '/operator/availability', label: 'Pricing & Availability', hint: 'Vehicle rates and slot capacity', icon: 'sliders' },
  { to: '/operator/bookings', label: 'Bookings', hint: 'Reservations at your facilities', icon: 'calendar' },
  { to: '/operator/occupancy', label: 'Live Occupancy', hint: 'Real-time space usage', icon: 'car' },
  ...(isPreviewMode ? [] : [{ to: '/profile', label: 'Driver Profile & Passes', hint: 'Your own bookings and gate passes', icon: 'user' }]),
  { to: '/', label: 'Public Parkly site', hint: 'See what drivers see', icon: 'home' },
])

const themeOptions = [
  { value: 'light', label: 'Light', hint: 'Bright, high clarity' },
  { value: 'dark', label: 'Dark', hint: 'Easy on the eyes' },
  { value: 'system', label: 'System', hint: 'Follow device setting' },
]

const completeness = computed(() => {
  const a = account.value
  if (!a) return 0
  const checks = [a.name, a.email, a.phone, a.email_verified_at, a.phone_verified_at, displayAvatar.value]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
})

onMounted(loadProfile)
</script>

<template>
  <section class="ops-dash">
    <!-- Compact Full-Width Profile Banner -->
    <header v-if="account" class="ops-banner">
      <div class="ops-banner__left">
        <button
          type="button"
          class="ops-banner__avatar"
          :disabled="isPreviewMode"
          :aria-label="isPreviewMode ? 'Profile photo' : 'Change profile photo'"
          @click="chooseAvatar"
        >
          <img v-if="displayAvatar" :src="displayAvatar" :alt="account.name || 'Operator'" />
          <span v-else>{{ initials }}</span>
        </button>
        <input ref="avatarInput" type="file" accept="image/*" class="sr-only-file" @change="handleAvatarChange" />
        <div class="ops-banner__meta">
          <div class="ops-banner__title-row">
            <h2>{{ account.name || 'Operator account' }}</h2>
            <span class="ops-badge ops-badge--brand">Parking Operator</span>
            <span class="ops-badge" :class="account.is_active ? 'ops-badge--ok' : 'ops-badge--warn'">
              {{ account.is_active ? 'Active' : 'Inactive' }}
            </span>
          </div>
          <div class="ops-banner__verifications">
            <span class="ops-vtag" :class="account.email_verified_at ? 'is-ok' : 'is-warn'">
              <Icon :name="account.email_verified_at ? 'check' : 'alert'" />
              Email {{ account.email_verified_at ? 'verified' : 'unverified' }}
            </span>
            <span class="ops-vtag" :class="account.phone_verified_at ? 'is-ok' : 'is-warn'">
              <Icon :name="account.phone_verified_at ? 'check' : 'alert'" />
              Phone {{ account.phone_verified_at ? 'verified' : 'unverified' }}
            </span>
          </div>
        </div>
      </div>

      <div class="ops-banner__right">
        <div class="ops-completeness">
          <div class="ops-completeness__head">
            <span>Profile completeness</span>
            <strong>{{ completeness }}%</strong>
          </div>
          <div class="ops-completeness__bar"><span :style="{ width: `${completeness}%` }" /></div>
        </div>
        <div class="ops-banner__actions">
          <RouterLink v-if="!isPreviewMode" to="/profile" class="ops-btn ops-btn--ghost">
            <Icon name="user" /> Driver Profile
          </RouterLink>
          <RouterLink to="/operator" class="ops-btn ops-btn--primary">
            <Icon name="grid" /> Back to Overview
          </RouterLink>
        </div>
      </div>
    </header>

    <div v-if="isPreviewMode" class="settings-preview-notice" role="status">
      <span class="preview-badge">PREVIEW DATA</span>
      <p>Illustrative account details only. Profile and password changes are disabled and will not be sent to the backend.</p>
    </div>

    <div v-if="isLoading" class="ops-state" role="status">
      <span class="loading-spinner" />
      <p>Loading your account settings…</p>
    </div>

    <div v-else-if="loadError" class="ops-state ops-state--error" role="alert">
      <Icon name="alert" />
      <p>{{ loadError }}</p>
      <AppButton variant="secondary" size="sm" type="button" @click="loadProfile">Retry</AppButton>
    </div>

    <div v-else-if="hasNoAccount" class="ops-state">
      <Icon name="info" />
      <h3>No account details available</h3>
      <p>There is no authenticated operator profile to display in this session.</p>
      <AppButton variant="secondary" size="sm" type="button" @click="loadProfile">Try again</AppButton>
    </div>

    <!-- 12-Column Full-Page Dashboard Grid -->
    <div v-else-if="account" class="ops-grid">
      <!-- ROW 1: Personal Information (8 cols) + Account Status (4 cols) -->
      <article id="account-profile" class="ops-card ops-col-8">
        <header class="ops-card__head">
          <div>
            <h3>Personal Information</h3>
            <p>Photo, contact details and channel verification.</p>
          </div>
        </header>

        <div v-if="profileSuccess" class="ops-alert ops-alert--ok" role="status"><Icon name="check" /> {{ profileSuccess }}</div>
        <div v-if="profileErrors.general" class="ops-alert ops-alert--err" role="alert"><Icon name="alert" /> {{ profileErrors.general }}</div>
        <div
          v-if="verificationNotice.message"
          class="ops-alert"
          :class="verificationNotice.type === 'error' ? 'ops-alert--err' : 'ops-alert--ok'"
          role="status"
        >
          {{ verificationNotice.message }}
        </div>

        <form id="operator-profile-form" class="ops-form" @submit.prevent="saveProfile">
          <div class="ops-form__2col">
            <!-- Photo control -->
            <div class="ops-photo-box">
              <div class="ops-photo-box__thumb">
                <img v-if="displayAvatar" :src="displayAvatar" alt="" />
                <span v-else>{{ initials }}</span>
              </div>
              <div class="ops-photo-box__actions">
                <strong>Profile photo</strong>
                <div class="ops-photo-box__btns">
                  <AppButton variant="secondary" size="sm" type="button" :disabled="isPreviewMode" @click="chooseAvatar">Upload</AppButton>
                  <AppButton v-if="displayAvatar" variant="ghost" size="sm" type="button" :disabled="isPreviewMode" @click="removeAvatar">Remove</AppButton>
                </div>
              </div>
            </div>

            <!-- Full Name -->
            <AppInput
              id="operator-profile-name"
              v-model="profileForm.name"
              label="Full name"
              :disabled="isPreviewMode || isLoading || isSavingProfile"
              :error="profileErrors.name"
              required
            />

            <!-- Email + inline verification -->
            <div class="ops-field-with-verify">
              <AppInput
                id="operator-profile-email"
                v-model="profileForm.email"
                type="email"
                label="Email address"
                :disabled="isPreviewMode || isLoading || isSavingProfile"
                :error="profileErrors.email"
                required
              />
              <div class="ops-verify-inline">
                <span class="ops-vtag" :class="account.email_verified_at ? 'is-ok' : 'is-warn'">
                  <Icon :name="account.email_verified_at ? 'check' : 'alert'" />
                  {{ account.email_verified_at ? 'Verified' : 'Unverified' }}
                </span>
                <button
                  v-if="!account.email_verified_at && !isPreviewMode"
                  type="button"
                  class="ops-mini-btn"
                  :disabled="isSendingEmailVerify || emailVerifyCooldown > 0"
                  @click="handleSendEmailVerification"
                >
                  {{ emailVerifyCooldown > 0 ? `Retry (${emailVerifyCooldown}s)` : (isSendingEmailVerify ? 'Sending…' : 'Send link') }}
                </button>
              </div>
            </div>

            <!-- Phone + inline OTP verification -->
            <div class="ops-field-with-verify">
              <AppInput
                id="operator-profile-phone"
                v-model="profileForm.phone"
                type="tel"
                label="Phone number"
                placeholder="+880 1700-000000"
                :disabled="isPreviewMode || isLoading || isSavingProfile"
                :error="profileErrors.phone"
              />
              <div class="ops-verify-inline">
                <span class="ops-vtag" :class="account.phone_verified_at && profileForm.phone.trim() === (account.phone || '') ? 'is-ok' : 'is-warn'">
                  <Icon :name="account.phone_verified_at && profileForm.phone.trim() === (account.phone || '') ? 'check' : 'alert'" />
                  {{ account.phone_verified_at && profileForm.phone.trim() === (account.phone || '') ? 'Verified' : 'Unverified' }}
                </span>
                <button
                  v-if="(!account.phone_verified_at || profileForm.phone.trim() !== (account.phone || '')) && !isPreviewMode"
                  type="button"
                  class="ops-mini-btn"
                  :disabled="isInitiatingPhoneVerify"
                  @click="handlePhoneVerificationAction"
                >
                  {{ isInitiatingPhoneVerify ? 'Sending…' : 'Verify OTP' }}
                </button>
              </div>
            </div>
          </div>
        </form>
      </article>

      <aside id="account-information" class="ops-card ops-col-4">
        <header class="ops-card__head">
          <div>
            <h3>Account Status</h3>
            <p>Role and membership details.</p>
          </div>
        </header>
        <dl class="ops-kv-list">
          <div>
            <dt>Account type</dt>
            <dd>{{ account.role === 'operator' ? 'Parking operator' : account.role }}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <span class="ops-badge" :class="account.is_active ? 'ops-badge--ok' : 'ops-badge--warn'">
                {{ account.is_active ? 'Active' : 'Inactive' }}
              </span>
            </dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{{ formatDate(account.created_at) }}</dd>
          </div>
          <div v-if="isPreviewMode">
            <dt>Sample account</dt>
            <dd>Illustrative only</dd>
          </div>
        </dl>
      </aside>

      <!-- ROW 2: Security (6 cols) + Notifications (6 cols) -->
      <article id="account-security" class="ops-card ops-col-6">
        <header class="ops-card__head">
          <div>
            <h3>Security</h3>
            <p>Update your password to keep your operator console secure.</p>
          </div>
        </header>

        <div v-if="passwordSuccess" class="ops-alert ops-alert--ok" role="status"><Icon name="check" /> {{ passwordSuccess }}</div>
        <div v-if="passwordErrors.general" class="ops-alert ops-alert--err" role="alert"><Icon name="alert" /> {{ passwordErrors.general }}</div>

        <form class="ops-form" @submit.prevent="updatePassword">
          <AppInput
            id="operator-current-password"
            v-model="passwordForm.current_password"
            type="password"
            label="Current password"
            :disabled="isPreviewMode || isSavingPassword"
            :error="passwordErrors.current_password"
            required
          />
          <div class="ops-form__2col">
            <div>
              <AppInput
                id="operator-new-password"
                v-model="passwordForm.password"
                type="password"
                label="New password"
                hint="At least 8 characters."
                :disabled="isPreviewMode || isSavingPassword"
                :error="passwordErrors.password"
                required
              />
              <PasswordStrengthBar :password="passwordForm.password" />
            </div>
            <AppInput
              id="operator-confirm-password"
              v-model="passwordForm.password_confirmation"
              type="password"
              label="Confirm password"
              :disabled="isPreviewMode || isSavingPassword"
              :error="passwordErrors.password_confirmation"
              required
            />
          </div>
          <div class="ops-card__foot">
            <AppButton variant="secondary" size="sm" type="submit" :loading="isSavingPassword" :disabled="isPreviewMode">
              Update password
            </AppButton>
          </div>
        </form>
      </article>

      <article id="notification-preferences" class="ops-card ops-col-6">
        <header class="ops-card__head">
          <div>
            <h3>Notifications</h3>
            <p>Control In-app, Email and SMS alerts for bookings and slots.</p>
          </div>
        </header>

        <div v-if="notifPrefSuccess" class="ops-alert ops-alert--ok" role="status"><Icon name="check" /> {{ notifPrefSuccess }}</div>
        <div v-if="notifPrefError" class="ops-alert ops-alert--err" role="alert"><Icon name="alert" /> {{ notifPrefError }}</div>

        <ul class="ops-switch-list">
          <li v-for="channel in notificationChannels" :key="channel.key" class="ops-switch-row">
            <span class="ops-switch-row__icon"><Icon :name="channel.icon" /></span>
            <span class="ops-switch-row__copy">
              <strong :id="`ch-${channel.key}`">{{ channel.label }}</strong>
              <small>{{ channel.hint }}</small>
            </span>
            <label class="ops-switch">
              <input
                v-model="notifForm[channel.key]"
                type="checkbox"
                role="switch"
                :aria-labelledby="`ch-${channel.key}`"
                :disabled="isPreviewMode || isSavingNotifPrefs"
              />
              <span class="ops-switch__track" aria-hidden="true"><span class="ops-switch__thumb" /></span>
            </label>
          </li>
        </ul>

        <div class="ops-card__foot">
          <AppButton
            variant="secondary"
            size="sm"
            type="button"
            :loading="isSavingNotifPrefs"
            :disabled="isPreviewMode"
            @click="saveNotificationPreferences"
          >
            Save channels
          </AppButton>
        </div>
      </article>

      <!-- ROW 3: Workspace (6 cols) + Appearance (6 cols) -->
      <article id="business-settings" class="ops-card ops-col-6">
        <header class="ops-card__head">
          <div>
            <h3>Workspace</h3>
            <p>Quick access to your facilities, rates and personal driver mode.</p>
          </div>
        </header>
        <div class="ops-shortcuts">
          <RouterLink v-for="link in workspaceLinks" :key="link.to" :to="link.to" class="ops-shortcut">
            <span class="ops-shortcut__icon"><Icon :name="link.icon" /></span>
            <span class="ops-shortcut__copy">
              <strong>{{ link.label }}</strong>
              <small>{{ link.hint }}</small>
            </span>
            <Icon name="arrow" class="ops-shortcut__arrow" />
          </RouterLink>
        </div>
      </article>

      <article id="preferences" class="ops-card ops-col-6">
        <header class="ops-card__head">
          <div>
            <h3>Appearance</h3>
            <p>Saved in this browser. Current theme: {{ currentTheme }}.</p>
          </div>
        </header>
        <div class="ops-theme-grid" role="radiogroup" aria-label="Theme options">
          <button
            v-for="option in themeOptions"
            :key="option.value"
            type="button"
            role="radio"
            class="ops-theme-card"
            :class="[`ops-theme-card--${option.value}`, { 'is-active': themePreference === option.value }]"
            :aria-checked="themePreference === option.value"
            :disabled="isPreviewMode"
            @click="updateTheme({ target: { value: option.value } })"
          >
            <span class="ops-theme-card__preview" aria-hidden="true"><i /><i /><i /></span>
            <strong>{{ option.label }}</strong>
            <small>{{ option.hint }}</small>
          </button>
        </div>
        <label class="ops-select-row">
          <span>Theme preference</span>
          <select aria-label="Theme preference" :value="themePreference" :disabled="isPreviewMode" @change="updateTheme">
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <p v-if="isPreviewMode" class="field-note">Theme selection is read-only during the development preview.</p>
      </article>
    </div>

    <!-- Sticky Bottom Action Bar -->
    <div v-if="account && !isLoading && !loadError" class="ops-sticky-bar" role="region" aria-label="Profile actions">
      <span class="ops-sticky-bar__hint">
        {{ profileIsDirty ? 'You have unsaved profile changes.' : 'All profile changes are saved.' }}
      </span>
      <div class="ops-sticky-bar__btns">
        <AppButton
          variant="ghost"
          size="sm"
          type="button"
          :disabled="isPreviewMode || !profileIsDirty || isSavingProfile"
          @click="syncProfileForm(account); clearProfileErrors()"
        >
          Cancel
        </AppButton>
        <AppButton
          variant="primary"
          size="sm"
          type="submit"
          form="operator-profile-form"
          :loading="isSavingProfile"
          :disabled="isPreviewMode || isLoading || !profileIsDirty"
        >
          Save changes
        </AppButton>
      </div>
    </div>

    <PhoneOtpVerificationModal
      v-if="showPhoneOtpModal"
      v-model="showPhoneOtpModal"
      :phone="phoneOtpData.phone"
      :cooldown="phoneOtpData.cooldown"
      :dev-otp="phoneOtpData.devOtp"
      @verify="onVerifyOtpSubmit"
      @resend="onResendOtp"
      @change-number="onChangeNumberFromModal"
    />
  </section>
</template>

<style scoped>
.ops-dash {
  display: grid;
  gap: 16px;
  min-width: 0;
  max-width: 100%;
}

/* Compact Full-Width Profile Banner */
.ops-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 16px 20px;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.ops-banner__left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.ops-banner__avatar {
  display: grid;
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  place-items: center;
  overflow: hidden;
  padding: 0;
  border: 2px solid color-mix(in srgb, var(--color-primary) 30%, var(--color-border));
  border-radius: 14px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 18px;
  font-weight: 800;
  cursor: pointer;
}

.ops-banner__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ops-banner__meta {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.ops-banner__title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.ops-banner__title-row h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 750;
  letter-spacing: -.015em;
}

.ops-banner__verifications {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.ops-banner__right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.ops-completeness {
  display: grid;
  gap: 5px;
  min-width: 160px;
}

.ops-completeness__head {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--color-text-muted);
}

.ops-completeness__head strong {
  color: var(--color-text);
}

.ops-completeness__bar {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--color-surface-subtle);
}

.ops-completeness__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--color-primary);
  transition: width .25s ease;
}

.ops-banner__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ops-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 13px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 700;
  text-decoration: none;
  transition: filter .15s ease, border-color .15s ease;
}

.ops-btn :deep(.parkly-sprite-icon) {
  width: 15px;
  height: 15px;
}

.ops-btn--primary {
  color: #fff;
  background: var(--color-primary);
}

.ops-btn--ghost {
  border: 1px solid var(--color-border);
  color: var(--color-text);
  background: var(--color-surface);
}

.ops-btn--ghost:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.ops-badge {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.ops-badge--brand {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.ops-badge--ok {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
}

.ops-badge--warn {
  color: color-mix(in srgb, #b45309 85%, var(--color-text));
  background: rgba(245, 158, 11, .14);
}

.ops-vtag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-weight: 600;
}

.ops-vtag :deep(.parkly-sprite-icon) {
  width: 13px;
  height: 13px;
}

.ops-vtag.is-ok {
  color: var(--color-success);
}

.ops-vtag.is-warn {
  color: color-mix(in srgb, #b45309 85%, var(--color-text));
}

/* 12-Column Dashboard Grid */
.ops-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;
}

.ops-col-8 { grid-column: span 8; }
.ops-col-4 { grid-column: span 4; }
.ops-col-6 { grid-column: span 6; }

.ops-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  padding: 18px 20px;
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  box-shadow: var(--card-shadow);
}

.ops-card__head {
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.ops-card__head h3 {
  margin: 0;
  font-size: 15.5px;
  font-weight: 750;
}

.ops-card__head p {
  margin: 3px 0 0;
  color: var(--color-text-muted);
  font-size: 12px;
}

.ops-card__foot {
  display: flex;
  justify-content: flex-end;
  margin-top: auto;
  padding-top: 14px;
}

/* Forms inside cards */
.ops-form {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 14px;
}

.ops-form__2col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: start;
}

.ops-form :deep(.input-label) {
  font-size: 12px;
  font-weight: 600;
}

.ops-form :deep(.input-control) {
  height: 42px;
  font-size: 13.5px;
}

.ops-photo-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px dashed var(--color-border);
  border-radius: 12px;
  background: var(--color-surface-subtle);
}

.ops-photo-box__thumb {
  display: grid;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  place-items: center;
  overflow: hidden;
  border-radius: 11px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-weight: 800;
}

.ops-photo-box__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ops-photo-box__actions {
  display: grid;
  gap: 5px;
}

.ops-photo-box__actions strong {
  font-size: 12px;
}

.ops-photo-box__btns {
  display: flex;
  gap: 6px;
}

.ops-field-with-verify {
  display: grid;
  gap: 6px;
}

.ops-verify-inline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ops-mini-btn {
  min-height: 24px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 35%, var(--color-border));
  border-radius: 999px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.ops-mini-btn:disabled {
  opacity: .55;
  cursor: not-allowed;
}

/* Account Status KV List */
.ops-kv-list {
  display: grid;
  margin: 0;
}

.ops-kv-list > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--color-border);
  font-size: 13px;
}

.ops-kv-list > div:last-child {
  border-bottom: 0;
}

.ops-kv-list dt {
  color: var(--color-text-muted);
}

.ops-kv-list dd {
  margin: 0;
  font-weight: 600;
  text-align: right;
}

/* Alerts */
.ops-alert {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 12.5px;
}

.ops-alert :deep(.parkly-sprite-icon) {
  width: 15px;
  height: 15px;
  flex: 0 0 15px;
}

.ops-alert--ok {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 10%, var(--color-surface));
}

.ops-alert--err {
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

/* Switches */
.ops-switch-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ops-switch-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-surface-subtle);
}

.ops-switch-row__icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 9px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.ops-switch-row__icon :deep(.parkly-sprite-icon) {
  width: 16px;
  height: 16px;
}

.ops-switch-row__copy {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.ops-switch-row__copy strong {
  font-size: 13px;
}

.ops-switch-row__copy small {
  color: var(--color-text-muted);
  font-size: 11.5px;
}

.ops-switch {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  cursor: pointer;
}

.ops-switch input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.ops-switch__track {
  display: inline-flex;
  width: 42px;
  height: 24px;
  padding: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-text-muted) 35%, transparent);
  transition: background-color .18s ease;
}

.ops-switch__thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: transform .18s ease;
}

.ops-switch input:checked + .ops-switch__track {
  background: var(--color-primary);
}

.ops-switch input:checked + .ops-switch__track .ops-switch__thumb {
  transform: translateX(18px);
}

/* Shortcuts */
.ops-shortcuts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.ops-shortcut {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  color: var(--color-text);
  background: var(--color-surface-subtle);
  text-decoration: none;
  transition: border-color .15s ease;
}

.ops-shortcut:hover {
  border-color: var(--color-primary);
}

.ops-shortcut__icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 9px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.ops-shortcut__icon :deep(.parkly-sprite-icon) {
  width: 16px;
  height: 16px;
}

.ops-shortcut__copy {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.ops-shortcut__copy strong {
  font-size: 12.5px;
}

.ops-shortcut__copy small {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ops-shortcut__arrow {
  width: 14px;
  color: var(--color-text-muted);
}

/* Appearance */
.ops-theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.ops-theme-card {
  display: grid;
  gap: 3px;
  padding: 10px;
  border: 2px solid var(--color-border);
  border-radius: 12px;
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.ops-theme-card.is-active {
  border-color: var(--color-primary);
}

.ops-theme-card strong {
  font-size: 12.5px;
}

.ops-theme-card small {
  color: var(--color-text-muted);
  font-size: 11px;
}

.ops-theme-card__preview {
  display: grid;
  grid-template-columns: 1fr 2fr;
  grid-template-rows: 1fr 1fr;
  gap: 3px;
  height: 44px;
  margin-bottom: 6px;
  padding: 5px;
  border-radius: 7px;
  background: #f1f5f4;
}

.ops-theme-card__preview i {
  border-radius: 4px;
  background: #fff;
}

.ops-theme-card__preview i:first-child {
  grid-row: span 2;
  background: #d7efe8;
}

.ops-theme-card--dark .ops-theme-card__preview { background: #0f172a; }
.ops-theme-card--dark .ops-theme-card__preview i { background: #1e293b; }
.ops-theme-card--dark .ops-theme-card__preview i:first-child { background: #134e4a; }
.ops-theme-card--system .ops-theme-card__preview { background: linear-gradient(135deg, #f1f5f4 50%, #0f172a 50%); }

.ops-select-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  font-size: 12.5px;
  font-weight: 600;
}

.ops-select-row select {
  min-width: 120px;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
}

/* Sticky Bottom Action Bar */
.ops-sticky-bar {
  position: sticky;
  bottom: 12px;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 18px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--color-surface) 92%, transparent);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 28px rgba(10, 40, 34, .1);
}

.ops-sticky-bar__hint {
  color: var(--color-text-muted);
  font-size: 12.5px;
  font-weight: 600;
}

.ops-sticky-bar__btns {
  display: flex;
  gap: 8px;
}

/* States */
.ops-state {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 40px 20px;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  color: var(--color-text-muted);
  background: var(--color-surface);
  font-size: 13px;
  text-align: center;
}

.ops-state h3, .ops-state p { margin: 0; }
.ops-state--error { color: var(--color-danger); }

.settings-preview-notice {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 24%, var(--color-border));
  border-radius: 14px;
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
}

.settings-preview-notice p { margin: 0; color: var(--color-text-muted); font-size: 12.5px; }
.preview-badge { padding: 4px 9px; border-radius: 999px; color: var(--color-primary); background: var(--color-primary-light); font-size: 10.5px; font-weight: 800; }
.loading-spinner { width: 26px; height: 26px; border: 3px solid var(--color-border); border-top-color: var(--color-primary); border-radius: 50%; animation: ops-spin .7s linear infinite; }
@keyframes ops-spin { to { transform: rotate(360deg); } }
.field-note { margin: 8px 0 0; color: var(--color-text-muted); font-size: 11.5px; }
.sr-only-file { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

/* Responsive: 768px = 2-column grid; 320px = 1-column stack */
@media (max-width: 1023px) {
  .ops-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ops-col-8 { grid-column: span 2; }
  .ops-col-4, .ops-col-6 { grid-column: span 1; }
}

@media (max-width: 767px) {
  .ops-grid {
    grid-template-columns: 1fr;
  }
  .ops-col-8, .ops-col-4, .ops-col-6 {
    grid-column: span 1;
  }
  .ops-form__2col,
  .ops-shortcuts,
  .ops-theme-grid {
    grid-template-columns: 1fr;
  }
  .ops-banner {
    padding: 14px 16px;
  }
  .ops-card {
    padding: 16px;
  }
  .ops-sticky-bar {
    bottom: 72px;
  }
}
</style>
