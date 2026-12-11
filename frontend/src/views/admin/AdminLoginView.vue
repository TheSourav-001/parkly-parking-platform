<template>
  <div class="admin-login-split">
    <!-- Left: Concrete Parking Garage Visual Panel -->
    <div class="visual-panel">
      <img :src="garageImg" alt="Modern concrete parking garage at blue hour" class="garage-photo" />
      <div class="mint-overlay" aria-hidden="true"></div>
      <div class="scan-beam" aria-hidden="true"></div>
      <div class="visual-scrim" aria-hidden="true"></div>
      <div class="visual-logo">
        <img :src="logoUrl" alt="Parkly" class="panel-logo" />
        <span class="panel-brand">Parkly</span>
      </div>
    </div>

    <!-- Right: Dark Navy Sign-In Panel -->
    <div class="form-panel">
      <div class="login-card">
        <div class="login-header">
          <h1>Admin sign in</h1>
          <p>Authorized personnel only</p>
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div v-if="errorMsg" class="error-banner" role="alert">{{ errorMsg }}</div>

          <label class="field">
            <span class="field-label">Admin Email</span>
            <input
              v-model="email"
              type="email"
              name="email"
              required
              placeholder="admin@parkly.bd"
              autocomplete="email"
            />
          </label>

          <label class="field">
            <span class="field-label">Password</span>
            <div class="password-wrap">
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                name="password"
                required
                placeholder="Enter your password"
                autocomplete="current-password"
              />
              <button
                type="button"
                class="toggle-pw"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <svg v-if="showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
                <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
            </div>
          </label>

          <button type="submit" class="submit-btn" :disabled="loading">
            <span v-if="loading" class="spinner" aria-hidden="true"></span>
            <span>{{ loading ? 'Signing in…' : 'Sign In to Admin' }}</span>
          </button>
        </form>

        <div class="login-footer">
          <router-link to="/">← Return to Parkly</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import logoUrl from '../../assets/logo.png';
import garageImg from '../../assets/admin-garage.jpg';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const email = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const errorMsg = ref('');

const handleLogin = async () => {
  if (loading.value) return;
  loading.value = true;
  errorMsg.value = '';
  try {
    await authStore.login({ email: email.value, password: password.value });
    if (authStore.user?.role !== 'admin') {
      await authStore.logout();
      errorMsg.value = 'Access denied. Administrator privileges required.';
      return;
    }
    const redirect = route.query.redirect || '/admin';
    router.push(String(redirect));
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Invalid credentials.';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.admin-login-split {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  background-color: #070e1a;
  color: #f8fafc;
}

/* Left Visual Panel */
.visual-panel {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: flex-start;
  padding: 32px;
  background: #050a14;
}

.garage-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 60%;
  animation: fadeInImage 500ms ease-out both, garageSlowPan 18s ease-in-out infinite alternate;
}

.mint-overlay {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 30% 30%, rgba(52, 211, 153, 0.38), rgba(17, 165, 131, 0.14) 50%, transparent 78%),
    linear-gradient(120deg, transparent 20%, rgba(52, 211, 153, 0.16) 50%, transparent 80%);
  background-size: 100% 100%, 200% 200%;
  pointer-events: none;
  animation: mintPulseSettle 2.4s ease-out both, mintSweep 8s ease-in-out infinite alternate;
}

.scan-beam {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(52, 211, 153, 0.75), transparent);
  box-shadow: 0 0 18px 2px rgba(52, 211, 153, 0.45);
  pointer-events: none;
  animation: scanBeam 5.5s ease-in-out infinite;
}

.visual-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(7, 14, 26, 0.55) 0%, rgba(7, 14, 26, 0.15) 45%, rgba(7, 14, 26, 0.65) 100%);
  pointer-events: none;
}

.visual-logo {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.panel-logo {
  width: 36px;
  height: 36px;
  object-fit: contain;
  border-radius: 8px;
}

.panel-brand {
  font-size: 1.15rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.01em;
}

/* Right White Theme Form Panel */
.form-panel {
  display: grid;
  place-items: center;
  padding: 32px 24px;
  background: #ffffff;
  color: #0f172a;
}

.login-card {
  width: 100%;
  max-width: 380px;
  animation: fadeUpForm 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

.login-header {
  margin-bottom: 28px;
  animation: fadeUpForm 360ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both;
}

.login-form .field:nth-child(1) {
  animation: fadeUpForm 380ms cubic-bezier(0.16, 1, 0.3, 1) 110ms both;
}

.login-form .field:nth-child(2) {
  animation: fadeUpForm 380ms cubic-bezier(0.16, 1, 0.3, 1) 160ms both;
}

.submit-btn {
  animation: fadeUpForm 380ms cubic-bezier(0.16, 1, 0.3, 1) 210ms both;
}

.login-header h1 {
  margin: 0;
  font-size: 1.65rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.login-header p {
  margin: 6px 0 0;
  font-size: 0.88rem;
  color: #64748b;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.field-label {
  font-size: 0.84rem;
  font-weight: 600;
  color: #334155;
}

.login-form input {
  width: 100%;
  box-sizing: border-box;
  padding: 11px 14px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  font-size: 0.94rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.login-form input::placeholder {
  color: #94a3b8;
}

/* Keep light slate styling under Chrome autofill */
.login-form input:-webkit-autofill,
.login-form input:-webkit-autofill:hover,
.login-form input:-webkit-autofill:focus {
  -webkit-box-shadow: 0 0 0 1000px #f8fafc inset;
  -webkit-text-fill-color: #0f172a;
  caret-color: #0f172a;
  transition: background-color 5000s ease-in-out 0s;
}

.login-form input:focus-visible {
  outline: none;
  border-color: #34d399;
  box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.24);
}

.password-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.password-wrap input {
  padding-right: 44px;
}

.toggle-pw {
  position: absolute;
  right: 10px;
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 5px;
  display: grid;
  place-items: center;
  border-radius: 6px;
}

.toggle-pw:hover {
  color: #0e7a66;
}

.toggle-pw:focus-visible {
  outline: 2px solid #34d399;
  outline-offset: 2px;
}

.error-banner {
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 0.85rem;
  font-weight: 500;
}

.submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 10px;
  border: none;
  background: #10b981;
  color: #042f2e;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.15s;
}

.submit-btn:hover:not(:disabled) {
  background: #34d399;
  transform: translateY(-1px);
}

.submit-btn:focus-visible {
  outline: 2px solid #34d399;
  outline-offset: 3px;
}

.submit-btn:disabled {
  opacity: 0.72;
  cursor: not-allowed;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(4, 47, 46, 0.25);
  border-top-color: #042f2e;
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

.login-footer {
  margin-top: 24px;
  text-align: center;
  font-size: 0.86rem;
}

.login-footer a {
  color: #0e7a66;
  text-decoration: none;
  font-weight: 600;
  border-radius: 4px;
  padding: 2px 4px;
}

.login-footer a:hover {
  text-decoration: underline;
}

.login-footer a:focus-visible {
  outline: 2px solid #34d399;
  outline-offset: 2px;
}

/* Animations */
@keyframes fadeInImage {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes fadeUpForm {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes mintPulseSettle {
  0% { opacity: 0.25; }
  45% { opacity: 0.95; }
  100% { opacity: 0.6; }
}

@keyframes garageSlowPan {
  0% { transform: scale(1) translate3d(0, 0, 0); }
  100% { transform: scale(1.06) translate3d(-1%, -1%, 0); }
}

@keyframes mintSweep {
  0% { background-position: 0% 0%, 0% 50%; }
  100% { background-position: 0% 0%, 100% 50%; }
}

@keyframes scanBeam {
  0% { top: 15%; opacity: 0; }
  15% { opacity: 0.85; }
  85% { opacity: 0.85; }
  100% { top: 88%; opacity: 0; }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Mobile Stacked Layout */
@media (max-width: 900px) {
  .admin-login-split {
    grid-template-columns: 1fr;
    grid-template-rows: 200px 1fr;
  }

  .visual-panel {
    padding: 20px 24px;
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .garage-photo,
  .mint-overlay,
  .scan-beam,
  .login-card,
  .spinner {
    animation: none !important;
  }

  .login-card {
    opacity: 1;
    transform: none;
  }
}
</style>
