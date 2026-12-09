<template>
  <div class="admin-shell" :class="{ 'sidebar-collapsed': collapsed }">
    <div v-if="mobileOpen" class="mobile-backdrop" @click="mobileOpen = false"></div>

    <aside class="admin-sidebar" :class="{ open: mobileOpen }">
      <div class="sidebar-brand">
        <router-link to="/admin" class="brand-link">
          <span class="brand-badge">P</span>
          <span v-if="!collapsed" class="brand-text">Parkly <small>Admin</small></span>
        </router-link>
        <button class="collapse-btn desktop-only" @click="collapsed = !collapsed" title="Toggle Sidebar" aria-label="Toggle Sidebar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path v-if="collapsed" d="M9 18l6-6-6-6" />
            <path v-else d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </div>

      <nav class="sidebar-nav">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :exact="item.exact"
          @click="mobileOpen = false"
        >
          <span class="nav-dot"></span>
          <span v-if="!collapsed" class="nav-label">{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <button class="nav-item signout-btn" @click="handleLogout">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span v-if="!collapsed" class="nav-label">Sign Out</span>
        </button>
        <router-link to="/" class="nav-item back-site">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          <span v-if="!collapsed" class="nav-label">Public Site</span>
        </router-link>
      </div>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="topbar-left">
          <button class="mobile-menu-btn" @click="mobileOpen = true" aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div class="quick-search">
            <input
              v-model="quickQuery"
              type="search"
              placeholder="Quick jump (facilities, bookings, users)..."
              @keydown.enter="handleQuickSearch"
            />
          </div>
        </div>

        <div class="topbar-right">
          <button class="icon-btn" @click="toggleTheme" :title="isDark ? 'Switch to Light' : 'Switch to Dark'" aria-label="Toggle Theme">
            <svg v-if="isDark" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>

          <div class="notif-wrapper">
            <button class="icon-btn" @click="notifOpen = !notifOpen" title="Notifications" aria-label="Notifications">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span v-if="adminStore.unreadNotificationsCount > 0" class="notif-dot">
                {{ adminStore.unreadNotificationsCount }}
              </span>
            </button>
            <div v-if="notifOpen" class="notif-dropdown">
              <div class="notif-header">
                <strong>Notifications</strong>
                <button class="link-btn" @click="adminStore.markAllNotificationsRead()">Mark all read</button>
              </div>
              <div v-if="adminStore.notifications.length === 0" class="notif-empty">No notifications</div>
              <div
                v-for="n in adminStore.notifications.slice(0, 6)"
                :key="n.id"
                class="notif-item"
                :class="{ unread: !n.read_at }"
                @click="adminStore.markNotificationRead(n.id)"
              >
                <div class="notif-title">{{ n.title }}</div>
                <div class="notif-msg">{{ n.message }}</div>
              </div>
            </div>
          </div>

          <div class="admin-profile">
            <span class="avatar">{{ userInitial }}</span>
            <span class="profile-name">{{ authStore.user?.name || 'Admin' }}</span>
          </div>
        </div>
      </header>

      <main class="admin-content">
        <router-view />
      </main>
    </div>

    <div class="toast-stack">
      <div v-for="t in adminStore.toasts" :key="t.id" class="toast-item" :class="t.type">
        {{ t.message }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import { useAdminStore } from '../../stores/admin';

const router = useRouter();
const authStore = useAuthStore();
const adminStore = useAdminStore();

const collapsed = ref(false);
const mobileOpen = ref(false);
const notifOpen = ref(false);
const quickQuery = ref('');
const isDark = ref(document.documentElement.getAttribute('data-theme') === 'dark');

const navItems = [
  { to: '/admin', label: 'Overview', exact: true },
  { to: '/admin/facilities', label: 'Facilities & Rates' },
  { to: '/admin/master-data', label: 'Vehicles & Locations' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/payments', label: 'Payments & Invoices' },
  { to: '/admin/users', label: 'Users & Roles' },
  { to: '/admin/enquiries', label: 'Operator Enquiries' },
  { to: '/admin/reviews', label: 'Reviews Moderation' },
  { to: '/admin/support', label: 'Support & Newsletter' },
  { to: '/admin/audit-logs', label: 'Audit Logs & System' },
];

const userInitial = computed(() => (authStore.user?.name || 'A').charAt(0).toUpperCase());

const toggleTheme = () => {
  isDark.value = !isDark.value;
  const theme = isDark.value ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('parkly-theme', theme);
};

const handleQuickSearch = () => {
  const q = quickQuery.value.trim();
  if (!q) return;
  if (q.toLowerCase().startsWith('pk-')) {
    router.push({ path: '/admin/bookings', query: { search: q } });
  } else {
    router.push({ path: '/admin/facilities', query: { search: q } });
  }
  quickQuery.value = '';
};

const handleLogout = async () => {
  await authStore.logout();
  router.push('/admin/login');
};

onMounted(() => {
  adminStore.fetchNotifications().catch(() => {});
});
</script>

<style scoped>
.admin-shell {
  display: flex;
  min-height: 100vh;
  background-color: var(--bg-primary, #f8fafc);
  background-image:
    linear-gradient(to right, rgba(17, 165, 131, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(17, 165, 131, 0.06) 1px, transparent 1px);
  background-size: 32px 32px;
  color: var(--text-primary, #0f172a);
}

.admin-sidebar {
  width: 256px;
  background: var(--card-bg, #ffffff);
  border-right: 1px solid var(--border-color, #e2e8f0);
  display: flex;
  flex-direction: column;
  transition: width 0.2s ease, transform 0.2s ease;
  z-index: 40;
}

.sidebar-collapsed .admin-sidebar { width: 72px; }

.sidebar-brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--border-color, #e2e8f0);
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: inherit;
  font-weight: 700;
  font-size: 1.05rem;
}

.brand-badge {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: linear-gradient(135deg, #0a4d42, #11a583);
  color: #fff;
  display: grid;
  place-items: center;
  font-weight: 800;
}

.brand-text small {
  font-size: 0.72rem;
  color: #11a583;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.collapse-btn {
  background: transparent;
  border: 1px solid var(--border-color, #cbd5e1);
  border-radius: 6px;
  padding: 4px 6px;
  cursor: pointer;
  color: inherit;
  display: grid;
  place-items: center;
}

.sidebar-nav {
  flex: 1;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  text-decoration: none;
  color: var(--text-secondary, #475569);
  font-weight: 500;
  font-size: 0.88rem;
  background: transparent;
  border: none;
  width: 100%;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.nav-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.55;
  flex-shrink: 0;
}

.nav-item:hover {
  background: rgba(17, 165, 131, 0.08);
  color: #0e7a66;
}

.nav-item.router-link-exact-active {
  background: linear-gradient(135deg, #0a4d42, #0e7a66);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(10, 77, 66, 0.22);
}

.nav-item.router-link-exact-active .nav-dot { opacity: 1; }

.sidebar-footer {
  padding: 12px 10px;
  border-top: 1px solid var(--border-color, #e2e8f0);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.signout-btn:hover { color: #dc2626; background: rgba(220, 38, 38, 0.08); }

.admin-main { flex: 1; display: flex; flex-direction: column; min-width: 0; }

.admin-topbar {
  height: 64px;
  background: var(--card-bg, #ffffff);
  border-bottom: 1px solid var(--border-color, #e2e8f0);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.topbar-left { display: flex; align-items: center; gap: 12px; flex: 1; }

.mobile-menu-btn {
  display: none;
  background: transparent;
  border: 1px solid var(--border-color, #cbd5e1);
  border-radius: 6px;
  padding: 6px 8px;
  cursor: pointer;
  color: inherit;
}

.quick-search input {
  width: 100%;
  max-width: 340px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--border-color, #cbd5e1);
  background: var(--bg-primary, #f8fafc);
  color: inherit;
  font-size: 0.875rem;
}

.topbar-right { display: flex; align-items: center; gap: 12px; }

.icon-btn {
  position: relative;
  background: var(--bg-primary, #f1f5f9);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 8px;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  cursor: pointer;
  color: inherit;
}

.notif-dot {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #ef4444;
  color: #fff;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 999px;
}

.notif-wrapper { position: relative; }

.notif-dropdown {
  position: absolute;
  right: 0;
  top: 46px;
  width: 320px;
  background: var(--card-bg, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.14);
  z-index: 50;
  overflow: hidden;
}

.notif-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid var(--border-color, #e2e8f0);
}

.link-btn { background: none; border: none; color: #0e7a66; font-size: 0.8rem; cursor: pointer; font-weight: 600; }
.notif-item { padding: 10px 14px; border-bottom: 1px solid var(--border-color, #f1f5f9); cursor: pointer; }
.notif-item.unread { background: rgba(17, 165, 131, 0.08); }
.notif-title { font-size: 0.85rem; font-weight: 600; }
.notif-msg { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.notif-empty { padding: 20px; text-align: center; color: var(--text-secondary, #64748b); font-size: 0.85rem; }

.admin-profile { display: flex; align-items: center; gap: 8px; }
.avatar { width: 34px; height: 34px; border-radius: 999px; background: #0e7a66; color: #fff; display: grid; place-items: center; font-weight: 700; }
.profile-name { font-size: 0.875rem; font-weight: 600; }
.admin-content { flex: 1; padding: 24px; overflow-y: auto; }

.toast-stack { position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 100; }
.toast-item { background: #0a4d42; color: #fff; padding: 10px 16px; border-radius: 8px; font-size: 0.875rem; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2); }
.toast-item.error { background: #dc2626; }
.mobile-backdrop { display: none; }

@media (max-width: 900px) {
  .desktop-only { display: none; }
  .mobile-menu-btn { display: inline-flex; }
  .admin-sidebar { position: fixed; top: 0; left: 0; bottom: 0; transform: translateX(-100%); }
  .admin-sidebar.open { transform: translateX(0); }
  .mobile-backdrop { display: block; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.45); z-index: 35; }
}
</style>
