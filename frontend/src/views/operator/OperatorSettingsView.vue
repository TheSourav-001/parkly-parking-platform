<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '../../components/common/AppButton.vue'
import AppInput from '../../components/common/AppInput.vue'
import Icon from '../../components/icons/Icon.vue'
import { useTheme } from '../../composables/useTheme'
import { operatorService } from '../../services/operatorService'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const { currentTheme, themePreference, setTheme } = useTheme()
const isPreviewMode = operatorService.isPreviewMode()
const isLoading = ref(!isPreviewMode)
const loadError = ref('')
const hasNoAccount = ref(false)
const isSavingProfile = ref(false)
const isSavingPassword = ref(false)
const profileSuccess = ref('')
const passwordSuccess = ref('')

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

function formatDate(value) {
  if (!value) return 'Not provided'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

onMounted(loadProfile)
</script>

<template>
  <section class="operator-settings-page">
    <header class="settings-page-heading">
      <div>
        <p class="eyebrow">WORKSPACE PREFERENCES</p>
        <h2>Settings</h2>
        <p class="muted-copy">Manage your operator account, security and dashboard preferences.</p>
      </div>
    </header>

    <div v-if="isPreviewMode" class="settings-preview-notice" role="status">
      <span class="preview-badge">PREVIEW DATA</span>
      <p>Illustrative account details only. Profile and password changes are disabled and will not be sent to the backend.</p>
    </div>

    <div v-if="isLoading" class="settings-state-panel" role="status">
      <span class="loading-spinner" />
      <p>Loading your account settings…</p>
    </div>

    <div v-else-if="loadError" class="settings-error" role="alert">
      <span>{{ loadError }}</span>
      <AppButton variant="secondary" size="sm" type="button" @click="loadProfile">Retry</AppButton>
    </div>

    <div v-else-if="hasNoAccount" class="settings-empty-state">
      <span class="settings-card-icon"><Icon name="info" /></span>
      <h3>No account details available</h3>
      <p>There is no authenticated operator profile to display in this session.</p>
      <AppButton variant="secondary" size="sm" type="button" @click="loadProfile">Try again</AppButton>
    </div>

    <div v-else-if="account" class="settings-layout">
      <nav class="settings-section-nav" aria-label="Settings sections">
        <a href="#account-profile"><Icon name="info" /> Account profile</a>
        <a href="#account-security"><Icon name="shield" /> Security</a>
        <a href="#account-information"><Icon name="info" /> Account information</a>
        <a href="#business-settings"><Icon name="building" /> Business settings</a>
        <a href="#preferences"><Icon name="settings" /> Preferences</a>
      </nav>

      <div class="settings-content">
        <article id="account-profile" class="settings-card">
          <div class="settings-card-heading">
            <span class="settings-card-icon"><Icon name="info" /></span>
            <div>
              <p class="eyebrow">ACCOUNT PROFILE</p>
              <h3>Personal information</h3>
              <p>Update the contact information associated with your operator account.</p>
            </div>
          </div>

          <div v-if="profileSuccess" class="settings-success" role="status">{{ profileSuccess }}</div>
          <div v-if="profileErrors.general" class="settings-error-inline" role="alert">{{ profileErrors.general }}</div>

          <form class="settings-form" @submit.prevent="saveProfile">
            <AppInput
              id="operator-profile-name"
              v-model="profileForm.name"
              label="Full name"
              :disabled="isPreviewMode || isLoading || isSavingProfile"
              :error="profileErrors.name"
              required
            />
            <AppInput
              id="operator-profile-email"
              v-model="profileForm.email"
              type="email"
              label="Email address"
              :disabled="isPreviewMode || isLoading || isSavingProfile"
              :error="profileErrors.email"
              required
            />
            <AppInput
              id="operator-profile-phone"
              v-model="profileForm.phone"
              type="tel"
              label="Phone number"
              :disabled="isPreviewMode || isLoading || isSavingProfile"
              :error="profileErrors.phone"
            />
            <p class="field-note">Changing your email or phone may require verification again.</p>
            <div class="form-actions">
              <AppButton
                variant="primary"
                size="md"
                type="submit"
                :loading="isSavingProfile"
                :disabled="isPreviewMode || isLoading || !profileIsDirty"
              >
                Save profile
              </AppButton>
            </div>
          </form>
        </article>

        <article id="account-security" class="settings-card">
          <div class="settings-card-heading">
            <span class="settings-card-icon"><Icon name="shield" /></span>
            <div>
              <p class="eyebrow">SECURITY</p>
              <h3>Change password</h3>
              <p>Confirm your current password before choosing a new one.</p>
            </div>
          </div>

          <div v-if="passwordSuccess" class="settings-success" role="status">{{ passwordSuccess }}</div>
          <div v-if="passwordErrors.general" class="settings-error-inline" role="alert">{{ passwordErrors.general }}</div>

          <form class="settings-form" @submit.prevent="updatePassword">
            <AppInput
              id="operator-current-password"
              v-model="passwordForm.current_password"
              type="password"
              label="Current password"
              :disabled="isPreviewMode || isSavingPassword"
              :error="passwordErrors.current_password"
              required
            />
            <AppInput
              id="operator-new-password"
              v-model="passwordForm.password"
              type="password"
              label="New password"
              hint="Use at least 8 characters."
              :disabled="isPreviewMode || isSavingPassword"
              :error="passwordErrors.password"
              required
            />
            <AppInput
              id="operator-confirm-password"
              v-model="passwordForm.password_confirmation"
              type="password"
              label="Confirm new password"
              :disabled="isPreviewMode || isSavingPassword"
              :error="passwordErrors.password_confirmation"
              required
            />
            <div class="form-actions">
              <AppButton
                variant="secondary"
                size="md"
                type="submit"
                :loading="isSavingPassword"
                :disabled="isPreviewMode"
              >
                Update password
              </AppButton>
            </div>
          </form>
        </article>

        <article id="account-information" class="settings-card">
          <div class="settings-card-heading">
            <span class="settings-card-icon"><Icon name="info" /></span>
            <div>
              <p class="eyebrow">ACCOUNT INFORMATION</p>
              <h3>Operator account</h3>
              <p>Current account details and verification status.</p>
            </div>
          </div>

          <dl class="account-details">
            <div><dt>Account type</dt><dd>{{ account.role === 'operator' ? 'Parking operator' : account.role }}</dd></div>
            <div>
              <dt>Account status</dt>
              <dd><span class="status-pill" :class="{ 'is-active': account.is_active }">{{ account.is_active ? 'Active' : 'Inactive' }}</span></dd>
            </div>
            <div><dt>Email verification</dt><dd>{{ account.email_verified_at ? 'Verified' : 'Not verified' }}</dd></div>
            <div><dt>Phone verification</dt><dd>{{ account.phone_verified_at ? 'Verified' : 'Not verified' }}</dd></div>
            <div><dt>Member since</dt><dd>{{ formatDate(account.created_at) }}</dd></div>
            <div v-if="isPreviewMode"><dt>Sample account</dt><dd>Illustrative only</dd></div>
          </dl>
        </article>

        <article id="business-settings" class="settings-card business-settings-card">
          <div class="settings-card-heading">
            <span class="settings-card-icon"><Icon name="building" /></span>
            <div>
              <p class="eyebrow">BUSINESS SETTINGS</p>
              <h3>Facility details live in My Facilities</h3>
              <p>Manage facility names, addresses, contact details and operating status from the existing facility workspace.</p>
            </div>
          </div>
          <RouterLink to="/operator/facilities" class="settings-link">
            Go to My Facilities <Icon name="arrow" />
          </RouterLink>
        </article>

        <article id="preferences" class="settings-card">
          <div class="settings-card-heading">
            <span class="settings-card-icon"><Icon name="settings" /></span>
            <div>
              <p class="eyebrow">PREFERENCES</p>
              <h3>Appearance</h3>
              <p>Your theme preference is saved in this browser and does not change account data.</p>
            </div>
          </div>
          <label class="theme-preference">
            <span>
              <strong>Theme</strong>
              <small>Current appearance: {{ currentTheme }}</small>
            </span>
            <select
              aria-label="Theme preference"
              :value="themePreference"
              :disabled="isPreviewMode"
              @change="updateTheme"
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <p v-if="isPreviewMode" class="field-note">Theme selection is read-only during the development preview.</p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.operator-settings-page {
  display: grid;
  gap: 20px;
}

.settings-page-heading h2 {
  margin: 0;
  font-size: clamp(24px, 3vw, 32px);
  letter-spacing: -.04em;
}

.eyebrow {
  margin: 0 0 7px;
  color: var(--color-primary);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .13em;
}

.muted-copy {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.settings-preview-notice,
.settings-error,
.settings-state-panel,
.settings-card {
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.settings-preview-notice {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 15px;
  border-color: color-mix(in srgb, var(--color-primary) 24%, var(--color-border));
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
}

.settings-preview-notice p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.preview-badge {
  flex: 0 0 auto;
  padding: 6px 9px;
  border-radius: 99px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .08em;
}

.settings-layout {
  display: grid;
  grid-template-columns: minmax(170px, 220px) minmax(0, 1fr);
  align-items: start;
  gap: 20px;
}

.settings-section-nav {
  position: sticky;
  top: 20px;
  display: grid;
  gap: 5px;
  padding: 10px;
  border: 1px solid var(--color-border);
  border-radius: 13px;
  background: var(--color-surface);
}

.settings-section-nav a {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 38px;
  padding: 7px 9px;
  border-radius: 8px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
}

.settings-section-nav a:hover,
.settings-section-nav a:focus-visible {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.settings-section-nav :deep(.parkly-sprite-icon) {
  width: 15px;
  height: 15px;
}

.settings-content {
  display: grid;
  min-width: 0;
  gap: 16px;
}

.settings-card {
  min-width: 0;
  padding: 20px;
  scroll-margin-top: 20px;
}

.settings-card-heading {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 17px;
}

.settings-card-icon {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  border-radius: 11px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.settings-card-icon :deep(.parkly-sprite-icon) {
  width: 18px;
  height: 18px;
}

.settings-card-heading h3 {
  margin: 0;
  font-size: 15px;
  letter-spacing: -.02em;
}

.settings-card-heading p:last-child {
  margin: 5px 0 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.settings-form {
  display: grid;
  gap: 14px;
}

.settings-form :deep(.input-label) {
  font-size: 11px;
}

.settings-form :deep(.input-control) {
  height: 42px;
}

.field-note {
  margin: -5px 0 0;
  color: var(--color-text-subtle);
  font-size: 10px;
  line-height: 1.5;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
}

.settings-success,
.settings-error-inline {
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 9px;
  font-size: 11px;
  line-height: 1.45;
}

.settings-success {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 10%, var(--color-surface));
}

.settings-error-inline,
.settings-error {
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

.account-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
  margin: 0;
}

.account-details > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid var(--color-border);
  font-size: 11px;
}

.account-details dt {
  color: var(--color-text-muted);
}

.account-details dd {
  margin: 0;
  color: var(--color-text);
  font-weight: 600;
  text-align: right;
}

.status-pill {
  padding: 4px 8px;
  border-radius: 99px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 9px;
}

.status-pill.is-active {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
}

.settings-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.settings-link :deep(.parkly-sprite-icon) {
  width: 14px;
}

.theme-preference {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 13px 14px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-surface-subtle);
}

.theme-preference > span {
  display: grid;
  gap: 4px;
}

.theme-preference strong {
  font-size: 11px;
}

.theme-preference small {
  color: var(--color-text-muted);
  font-size: 10px;
}

.theme-preference select {
  min-width: 120px;
  height: 38px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-size: 11px;
}

.theme-preference select:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--color-ring) 35%, transparent);
  border-color: var(--color-border-focus);
}

.theme-preference select:disabled {
  cursor: not-allowed;
  opacity: .65;
}

.settings-state-panel {
  display: grid;
  min-height: 210px;
  justify-items: center;
  align-content: center;
  gap: 12px;
  color: var(--color-text-muted);
  font-size: 12px;
}

.settings-empty-state {
  display: grid;
  min-height: 220px;
  justify-items: center;
  align-content: center;
  gap: 10px;
  padding: 20px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  text-align: center;
}

.settings-empty-state h3,
.settings-empty-state p {
  margin: 0;
}

.settings-empty-state h3 {
  font-size: 14px;
}

.settings-empty-state p {
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.settings-state-panel p {
  margin: 0;
}

.loading-spinner {
  width: 25px;
  height: 25px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: settings-spin .7s linear infinite;
}

.settings-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 15px;
  border: 1px solid color-mix(in srgb, var(--color-danger) 25%, var(--color-border));
  font-size: 11px;
}

@keyframes settings-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 820px) {
  .settings-layout {
    grid-template-columns: 1fr;
  }

  .settings-section-nav {
    position: static;
    display: flex;
    overflow-x: auto;
    gap: 4px;
  }

  .settings-section-nav a {
    flex: 0 0 auto;
    white-space: nowrap;
  }
}

@media (max-width: 560px) {
  .settings-preview-notice {
    align-items: flex-start;
    flex-direction: column;
    gap: 7px;
  }

  .settings-card {
    padding: 15px;
  }

  .account-details {
    grid-template-columns: 1fr;
  }

  .theme-preference {
    align-items: flex-start;
    flex-direction: column;
  }

  .theme-preference select {
    width: 100%;
  }

  .form-actions,
  .form-actions :deep(.parkly-button) {
    width: 100%;
  }

  .settings-error {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
