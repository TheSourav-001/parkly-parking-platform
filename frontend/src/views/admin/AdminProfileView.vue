<template>
  <div class="admin-profile-page">
    <!-- Hero Profile Banner -->
    <section class="profile-hero">
      <div class="hero-cover"></div>
      <div class="hero-body">
        <div class="hero-identity">
          <div class="hero-avatar">
            <span>{{ initials }}</span>
            <span class="status-dot" title="Active Session"></span>
          </div>
          <div class="hero-meta">
            <div class="hero-title-row">
              <h1>{{ form.name || 'Parkly Admin' }}</h1>
              <span class="role-badge">Administrator</span>
            </div>
            <p class="hero-email">{{ form.email || 'admin@parkly.bd' }}</p>
            <div class="hero-chips">
              <span class="chip"><span class="dot-ok"></span> Active</span>
              <span class="chip">Full System Access</span>
              <span class="chip" v-if="adminStore.profile?.created_at">
                Joined {{ new Date(adminStore.profile.created_at).toLocaleDateString() }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Main 2-Column Workspace -->
    <div class="profile-grid">
      <!-- Left Column: Forms -->
      <div class="col-main">
        <div class="card">
          <div class="card-head">
            <div class="card-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div>
              <h2>Personal Information</h2>
              <p>Update your administrator display name, contact email, and phone.</p>
            </div>
          </div>

          <form @submit.prevent="saveProfile" class="form-grid">
            <label class="field">
              <span>Full Name</span>
              <input v-model="form.name" required placeholder="Enter full name" />
            </label>
            <label class="field">
              <span>Phone Number</span>
              <input v-model="form.phone" placeholder="+880 1XXX-XXXXXX" />
            </label>
            <label class="field full">
              <span>Email Address</span>
              <input v-model="form.email" type="email" required placeholder="admin@parkly.bd" />
            </label>
            <div class="form-actions full">
              <button type="submit" class="btn-primary" :disabled="savingProfile">
                {{ savingProfile ? 'Saving Changes...' : 'Save Changes' }}
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div>
              <h2>Security & Password</h2>
              <p>Use a strong password with at least 8 characters. All changes are audited.</p>
            </div>
          </div>

          <form @submit.prevent="savePassword" class="form-grid">
            <label class="field full">
              <span>Current Password</span>
              <input v-model="pw.current_password" type="password" required placeholder="Enter current password" />
            </label>
            <label class="field">
              <span>New Password</span>
              <input v-model="pw.password" type="password" minlength="8" required placeholder="Min 8 characters" />
            </label>
            <label class="field">
              <span>Confirm New Password</span>
              <input v-model="pw.password_confirmation" type="password" minlength="8" required placeholder="Re-enter password" />
            </label>
            <div class="strength-bar full" v-if="pw.password">
              <div class="strength-track">
                <div class="strength-fill" :style="{ width: strengthPercent + '%', background: strengthColor }"></div>
              </div>
              <span class="strength-label">{{ strengthLabel }}</span>
            </div>
            <div class="form-actions full">
              <button type="submit" class="btn-primary" :disabled="savingPw">
                {{ savingPw ? 'Updating...' : 'Update Password' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Right Column: Preferences & Activity -->
      <div class="col-side">
        <div class="card">
          <div class="card-head">
            <div class="card-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </div>
            <div>
              <h2>Notification Preferences</h2>
              <p>Control how you receive operational alerts.</p>
            </div>
          </div>

          <div class="pref-list">
            <div class="pref-item">
              <div>
                <strong>In-App System Alerts</strong>
                <p>Real-time dashboard notifications</p>
              </div>
              <label class="switch">
                <input type="checkbox" v-model="prefs.inApp" @change="savePrefs" />
                <span class="slider"></span>
              </label>
            </div>
            <div class="pref-item">
              <div>
                <strong>Email Security Digests</strong>
                <p>Weekly audit &amp; login summaries</p>
              </div>
              <label class="switch">
                <input type="checkbox" v-model="prefs.email" @change="savePrefs" />
                <span class="slider"></span>
              </label>
            </div>
            <div class="pref-item">
              <div>
                <strong>SMS Critical Alerts</strong>
                <p>High-priority payment or outage alerts</p>
              </div>
              <label class="switch">
                <input type="checkbox" v-model="prefs.sms" @change="savePrefs" />
                <span class="slider"></span>
              </label>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div>
              <h2>Recent Admin Activity</h2>
              <p>Your latest 5 audited actions.</p>
            </div>
          </div>

          <div v-if="adminStore.profileAuditLogs.length === 0" class="empty-state">
            No recent actions recorded yet.
          </div>
          <div v-else class="timeline">
            <div v-for="log in adminStore.profileAuditLogs" :key="log.id" class="timeline-item">
              <span class="tl-dot"></span>
              <div class="tl-content">
                <div class="tl-top">
                  <code>{{ log.action }}</code>
                  <span class="tl-time">{{ new Date(log.created_at).toLocaleString() }}</span>
                </div>
                <div class="tl-sub">{{ log.entity_type }} #{{ log.entity_id }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useAdminStore } from '../../stores/admin';
import { useAuthStore } from '../../stores/auth';

const adminStore = useAdminStore();
const authStore = useAuthStore();

const form = ref({ name: '', email: '', phone: '' });
const pw = ref({ current_password: '', password: '', password_confirmation: '' });
const prefs = ref({ inApp: true, email: true, sms: false });
const savingProfile = ref(false);
const savingPw = ref(false);

const initials = computed(() =>
  (form.value.name || 'PA')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
);

const strengthPercent = computed(() => {
  const p = pw.value.password || '';
  let score = 0;
  if (p.length >= 8) score += 35;
  if (/[A-Z]/.test(p)) score += 25;
  if (/[0-9]/.test(p)) score += 20;
  if (/[^A-Za-z0-9]/.test(p)) score += 20;
  return Math.min(100, score);
});

const strengthColor = computed(() => {
  if (strengthPercent.value < 50) return '#ef4444';
  if (strengthPercent.value < 80) return '#f59e0b';
  return '#11a583';
});

const strengthLabel = computed(() => {
  if (strengthPercent.value < 50) return 'Weak';
  if (strengthPercent.value < 80) return 'Good';
  return 'Strong';
});

const saveProfile = async () => {
  savingProfile.value = true;
  try {
    const updated = await adminStore.updateProfile(form.value);
    if (authStore.user) authStore.user = { ...authStore.user, ...updated };
  } catch (err) {
    adminStore.notify(err.response?.data?.message || 'Failed to update profile.', 'error');
  } finally {
    savingProfile.value = false;
  }
};

const savePassword = async () => {
  savingPw.value = true;
  try {
    await adminStore.updateProfilePassword(pw.value);
    pw.value = { current_password: '', password: '', password_confirmation: '' };
  } catch (err) {
    adminStore.notify(err.response?.data?.message || 'Failed to update password.', 'error');
  } finally {
    savingPw.value = false;
  }
};

const savePrefs = () => {
  localStorage.setItem('parkly_admin_prefs', JSON.stringify(prefs.value));
  adminStore.notify('Notification preferences saved.');
};

onMounted(async () => {
  const saved = localStorage.getItem('parkly_admin_prefs');
  if (saved) {
    try { prefs.value = JSON.parse(saved); } catch {}
  }
  await adminStore.fetchProfile();
  if (adminStore.profile) {
    form.value = {
      name: adminStore.profile.name || '',
      email: adminStore.profile.email || '',
      phone: adminStore.profile.phone || '',
    };
  }
});
</script>

<style scoped>
.admin-profile-page { display: flex; flex-direction: column; gap: 22px; max-width: 1180px; }

.profile-hero {
  background: var(--card-bg, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
}

.hero-cover {
  height: 104px;
  background: linear-gradient(135deg, #0a4d42 0%, #0e7a66 55%, #11a583 100%);
}

.hero-body { padding: 0 24px 22px; }

.hero-identity { display: flex; align-items: flex-end; gap: 18px; margin-top: -38px; flex-wrap: wrap; }

.hero-avatar {
  position: relative;
  width: 82px;
  height: 82px;
  border-radius: 20px;
  background: linear-gradient(135deg, #0e7a66, #0a4d42);
  color: #fff;
  font-size: 1.6rem;
  font-weight: 800;
  display: grid;
  place-items: center;
  border: 4px solid var(--card-bg, #ffffff);
  box-shadow: 0 8px 20px rgba(10, 77, 66, 0.25);
}

.status-dot {
  position: absolute;
  bottom: 4px;
  right: 4px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: #22c55e;
  border: 2px solid var(--card-bg, #ffffff);
}

.hero-meta { padding-top: 42px; flex: 1; min-width: 220px; }
.hero-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.hero-title-row h1 { margin: 0; font-size: 1.35rem; font-weight: 700; }
.role-badge { padding: 3px 10px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.hero-email { margin: 3px 0 10px; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.hero-chips { display: flex; gap: 8px; flex-wrap: wrap; }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; font-size: 0.76rem; font-weight: 500; background: var(--bg-primary, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); }
.dot-ok { width: 7px; height: 7px; border-radius: 999px; background: #22c55e; }

.profile-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 20px; align-items: start; }
@media (max-width: 960px) { .profile-grid { grid-template-columns: 1fr; } }

.col-main, .col-side { display: flex; flex-direction: column; gap: 20px; }

.card {
  background: var(--card-bg, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 16px;
  padding: 22px;
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.03);
}

.card-head { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 18px; }
.card-icon { width: 38px; height: 38px; border-radius: 10px; background: rgba(17, 165, 131, 0.12); color: #0e7a66; display: grid; place-items: center; flex-shrink: 0; }
.card-head h2 { margin: 0; font-size: 1rem; font-weight: 700; }
.card-head p { margin: 2px 0 0; font-size: 0.82rem; color: var(--text-secondary, #64748b); }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } }
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem; font-weight: 600; }
.field.full, .form-actions.full, .strength-bar.full { grid-column: 1 / -1; }
.field input { padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border-color, #cbd5e1); background: var(--bg-primary, #f8fafc); color: inherit; font-size: 0.88rem; transition: border-color 0.15s, box-shadow 0.15s; }
.field input:focus { outline: none; border-color: #0e7a66; box-shadow: 0 0 0 3px rgba(14, 122, 102, 0.15); }

.strength-bar { display: flex; align-items: center; gap: 10px; }
.strength-track { flex: 1; height: 6px; border-radius: 999px; background: var(--border-color, #e2e8f0); overflow: hidden; }
.strength-fill { height: 100%; border-radius: 999px; transition: width 0.2s, background 0.2s; }
.strength-label { font-size: 0.76rem; font-weight: 600; color: var(--text-secondary, #64748b); }

.btn-primary { padding: 10px 18px; border-radius: 10px; border: none; background: linear-gradient(135deg, #0a4d42, #0e7a66); color: #fff; font-weight: 600; font-size: 0.86rem; cursor: pointer; }
.btn-primary:disabled { opacity: 0.65; cursor: not-allowed; }

.pref-list { display: flex; flex-direction: column; gap: 12px; }
.pref-item { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; background: var(--bg-primary, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); }
.pref-item strong { font-size: 0.86rem; display: block; }
.pref-item p { margin: 2px 0 0; font-size: 0.76rem; color: var(--text-secondary, #64748b); }

.switch { position: relative; display: inline-block; width: 42px; height: 24px; flex-shrink: 0; }
.switch input { opacity: 0; width: 0; height: 0; }
.slider { position: absolute; cursor: pointer; inset: 0; background-color: #cbd5e1; border-radius: 999px; transition: 0.2s; }
.slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: #fff; border-radius: 50%; transition: 0.2s; }
.switch input:checked + .slider { background-color: #0e7a66; }
.switch input:checked + .slider:before { transform: translateX(18px); }

.timeline { display: flex; flex-direction: column; gap: 12px; }
.timeline-item { display: flex; gap: 12px; align-items: flex-start; padding-bottom: 12px; border-bottom: 1px solid var(--border-color, #f1f5f9); }
.timeline-item:last-child { border-bottom: none; padding-bottom: 0; }
.tl-dot { width: 8px; height: 8px; border-radius: 999px; background: #11a583; margin-top: 6px; flex-shrink: 0; }
.tl-content { flex: 1; min-width: 0; }
.tl-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.tl-time { font-size: 0.74rem; color: var(--text-secondary, #64748b); }
.tl-sub { font-size: 0.78rem; color: var(--text-secondary, #64748b); margin-top: 2px; }
.empty-state { padding: 20px; text-align: center; color: var(--text-secondary, #64748b); font-size: 0.85rem; }
</style>
