<template>
  <div class="admin-login-page">
    <div class="login-card">
      <div class="login-brand">
        <span class="brand-badge">P</span>
        <div>
          <h1>Parkly Admin Portal</h1>
          <p>Authorized personnel only</p>
        </div>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div v-if="errorMsg" class="error-banner">{{ errorMsg }}</div>

        <label>
          <span>Admin Email</span>
          <input v-model="email" type="email" required placeholder="admin@parkly.bd" autocomplete="email" />
        </label>

        <label>
          <span>Password</span>
          <input v-model="password" type="password" required placeholder="••••••••" autocomplete="current-password" />
        </label>

        <button type="submit" class="submit-btn" :disabled="loading">
          {{ loading ? 'Signing in...' : 'Sign In to Admin' }}
        </button>
      </form>

      <div class="login-footer">
        <router-link to="/">Return to Parkly</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../../stores/auth';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const email = ref('');
const password = ref('');
const loading = ref(false);
const errorMsg = ref('');

const handleLogin = async () => {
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
.admin-login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background-color: var(--bg-primary, #f8fafc);
  background-image:
    linear-gradient(to right, rgba(17, 165, 131, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(17, 165, 131, 0.06) 1px, transparent 1px);
  background-size: 32px 32px;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: var(--card-bg, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 12px 32px rgba(10, 77, 66, 0.08);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 24px;
}

.brand-badge {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: linear-gradient(135deg, #0a4d42, #11a583);
  color: #fff;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 1.2rem;
}

.login-brand h1 {
  margin: 0;
  font-size: 1.25rem;
}

.login-brand p {
  margin: 2px 0 0;
  font-size: 0.82rem;
  color: var(--text-secondary, #64748b);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.login-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 600;
}

.login-form input {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-color, #cbd5e1);
  background: var(--bg-primary, #f8fafc);
  color: inherit;
  font-size: 0.92rem;
}

.error-banner {
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.1);
  color: #dc2626;
  font-size: 0.85rem;
  font-weight: 500;
}

.submit-btn {
  padding: 11px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #0a4d42, #0e7a66);
  color: #fff;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
}

.submit-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.login-footer {
  margin-top: 20px;
  text-align: center;
  font-size: 0.85rem;
}

.login-footer a {
  color: #0e7a66;
  text-decoration: none;
  font-weight: 600;
}
</style>
