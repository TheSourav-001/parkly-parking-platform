<template>
  <div class="admin-shell" :class="{ 'sidebar-collapsed': collapsed }">
    <div v-if="mobileOpen" class="mobile-backdrop" @click="mobileOpen = false"></div>

    <aside class="admin-sidebar" :class="{ open: mobileOpen }">
      <div class="sidebar-brand">
        <router-link to="/admin" class="brand-link">
          <img src="/logo.png" alt="Parkly" class="brand-logo" onerror="this.style.display='none'" />
          <span v-if="!collapsed" class="brand-text">Parkly <small>Admin</small></span>
        </router-link>
        <button class="collapse-btn desktop-only" @click="collapsed = !collapsed" title="Toggle Sidebar" aria-label="Toggle Sidebar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path v-if="collapsed" d="M9 18l6-6-6-6" />
            <path v-else d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </div>

      <nav class="sidebar-nav">
        <div v-for="group in navGroups" :key="group.label" class="nav-group">
          <div v-if="!collapsed" class="group-label">{{ group.label }}</div>
          <router-link
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="nav-item"
            :title="collapsed ? item.label : ''"
            @click="mobileOpen = false"
          >
            <svg class="nav-svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path v-for="(d, i) in item.paths" :key="i" :d="d" />
            </svg>
            <span v-if="!collapsed" class="nav-label">{{ item.label }}</span>
            <span
              v-if="item.to === '/admin' && adminStore.unreadNotificationsCount > 0"
              class="sidebar-notif-dot"
              :title="`${adminStore.unreadNotificationsCount} unread notifications`"
            >
              {{ collapsed ? '' : (adminStore.unreadNotificationsCount > 99 ? '99+' : adminStore.unreadNotificationsCount) }}
            </span>
          </router-link>
        </div>
      </nav>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="topbar-left">
          <button class="mobile-menu-btn" @click="mobileOpen = true" aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div class="breadcrumb">
            <span class="bc-root">Admin</span>
            <span class="bc-sep">/</span>
            <span class="bc-current">{{ currentTitle }}</span>
          </div>
          <div class="quick-search">
            <input
              v-model="quickQuery"
              type="search"
              placeholder="Quick jump (PK-..., facility, user)..."
              @keydown.enter="handleQuickSearch"
            />
          </div>
        </div>

        <div class="topbar-right">
          <button class="icon-btn" @click="toggleTheme" :title="isDark ? 'Switch to Light' : 'Switch to Dark'" aria-label="Toggle Theme">
            <svg v-if="isDark" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>

          <div class="notif-wrapper">
            <button class="icon-btn" @click="notifOpen = !notifOpen; profileOpen = false" title="Notifications" aria-label="Notifications">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span v-if="adminStore.unreadNotificationsCount > 0" class="notif-dot">
                {{ adminStore.unreadNotificationsCount }}
              </span>
            </button>
            <div v-if="notifOpen" class="dropdown-menu notif-dropdown">
              <div class="dropdown-header">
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

          <div class="profile-wrapper">
            <button class="profile-trigger" @click="profileOpen = !profileOpen; notifOpen = false">
              <span class="avatar">{{ userInitial }}</span>
              <span class="profile-name">{{ authStore.user?.name || 'Admin' }}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div v-if="profileOpen" class="dropdown-menu profile-dropdown">
              <router-link to="/admin/profile" class="dropdown-item" @click="profileOpen = false">My Profile & Security</router-link>
              <router-link to="/" class="dropdown-item" @click="profileOpen = false">Public Site</router-link>
              <button class="dropdown-item danger" @click="handleLogout">Sign Out</button>
            </div>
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
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import { useAdminStore } from '../../stores/admin';
import '../../assets/admin-design.css';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const adminStore = useAdminStore();

const collapsed = ref(false);
const mobileOpen = ref(false);
const notifOpen = ref(false);
const profileOpen = ref(false);
const quickQuery = ref('');
const isDark = ref(document.documentElement.getAttribute('data-theme') === 'dark');

const navGroups = [
  {
    label: 'OPERATIONS',
    items: [
      { to: '/admin', label: 'Overview', paths: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'] },
      { to: '/admin/bookings', label: 'Bookings', paths: ['M4 7h16v10H4z', 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'] },
      { to: '/admin/payments', label: 'Payments & Invoices', paths: ['M2 7h20v12H2z', 'M2 11h20'] },
    ],
  },
  {
    label: 'DIRECTORY',
    items: [
      { to: '/admin/facilities', label: 'Facilities & Rates', paths: ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M9 17h6'] },
      { to: '/admin/master-data', label: 'Vehicles & Locations', paths: ['M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z', 'M12 11m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'] },
      { to: '/admin/users', label: 'Users & Roles', paths: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'] },
    ],
  },
  {
    label: 'MODERATION',
    items: [
      { to: '/admin/enquiries', label: 'Operator Enquiries', paths: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6'] },
      { to: '/admin/reviews', label: 'Reviews Moderation', paths: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'] },
      { to: '/admin/support', label: 'Support & Newsletter', paths: ['M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z', 'M22 6l-10 7L2 6'] },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { to: '/admin/audit-logs', label: 'Audit Logs & System', paths: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'] },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [
      { to: '/admin/profile', label: 'My Profile', paths: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'] },
      { to: '/', label: 'Site Preview', paths: ['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10'] },
    ],
  },
];

const currentTitle = computed(() => {
  const flat = navGroups.flatMap((g) => g.items);
  return flat.find((i) => i.to === route.path)?.label || 'Overview';
});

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
  profileOpen.value = false;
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
  background-color: var(--admin-bg);
  background-image:
    linear-gradient(to right, var(--admin-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--admin-grid) 1px, transparent 1px);
  background-size: 28px 28px;
  color: var(--admin-text);
}

.admin-sidebar {
  width: 260px;
  background: var(--admin-sidebar-bg);
  border-right: 1px solid var(--admin-border);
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

.brand-link { display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit; font-weight: 700; font-size: 1.05rem; }
.brand-logo { width: 28px; height: 28px; object-fit: contain; }
.brand-text small { font-size: 0.7rem; color: #0e7a66; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; }

.collapse-btn { background: transparent; border: 1px solid var(--border-color, #cbd5e1); border-radius: 6px; padding: 4px 6px; cursor: pointer; color: inherit; display: grid; place-items: center; }

.sidebar-nav { flex: 1; padding: 10px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
.group-label { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.08em; color: var(--text-secondary, #64748b); padding: 4px 10px; }

.nav-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px;
  border-radius: 8px;
  text-decoration: none;
  color: var(--text-secondary, #475569);
  font-weight: 500;
  font-size: 0.87rem;
  transition: background 0.15s, color 0.15s;
}

.nav-svg { flex-shrink: 0; }
.nav-item:hover { background: rgba(17, 165, 131, 0.08); color: #0e7a66; }
.nav-item.router-link-exact-active { background: linear-gradient(135deg, #0a4d42, #0e7a66); color: #ffffff; box-shadow: 0 4px 12px rgba(10, 77, 66, 0.22); }

.admin-main { flex: 1; display: flex; flex-direction: column; min-width: 0; }

.admin-topbar {
  height: 64px;
  background: transparent;
  border-bottom: 1px solid var(--admin-border);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.topbar-left { display: flex; align-items: center; gap: 16px; flex: 1; }
.breadcrumb { display: flex; align-items: center; gap: 6px; font-size: 0.88rem; white-space: nowrap; }
.bc-root { color: var(--text-secondary, #64748b); }
.bc-current { font-weight: 600; }

.mobile-menu-btn { display: none; background: transparent; border: 1px solid var(--border-color, #cbd5e1); border-radius: 6px; padding: 6px 8px; cursor: pointer; color: inherit; }

.quick-search input { width: 100%; max-width: 280px; padding: 7px 12px; border-radius: 8px; border: 1px solid var(--admin-border); background: transparent; color: var(--admin-text); font-size: 0.85rem; }

.topbar-right { display: flex; align-items: center; gap: 10px; }

.icon-btn { position: relative; background: transparent; border: 1px solid var(--admin-border); border-radius: 8px; width: 36px; height: 36px; display: grid; place-items: center; cursor: pointer; color: var(--admin-text); }

.notif-dot { position: absolute; top: -4px; right: -4px; background: #ef4444; color: #fff; font-size: 0.65rem; font-weight: 700; padding: 1px 5px; border-radius: 999px; }

.notif-wrapper, .profile-wrapper { position: relative; }

.dropdown-menu { position: absolute; right: 0; top: 44px; background: var(--card-bg, #ffffff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.14); z-index: 50; overflow: hidden; }
.notif-dropdown { width: 320px; }
.profile-dropdown { width: 200px; display: flex; flex-direction: column; padding: 6px; }

.dropdown-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.dropdown-item { padding: 9px 12px; border-radius: 8px; text-decoration: none; color: inherit; font-size: 0.85rem; text-align: left; background: transparent; border: none; cursor: pointer; }
.dropdown-item:hover { background: rgba(17, 165, 131, 0.08); }
.dropdown-item.danger { color: #dc2626; }

.link-btn { background: none; border: none; color: #0e7a66; font-size: 0.8rem; cursor: pointer; font-weight: 600; }
.notif-item { padding: 10px 14px; border-bottom: 1px solid var(--border-color, #f1f5f9); cursor: pointer; }
.notif-item.unread { background: rgba(17, 165, 131, 0.08); }
.notif-title { font-size: 0.85rem; font-weight: 600; }
.notif-msg { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.notif-empty { padding: 20px; text-align: center; color: var(--text-secondary, #64748b); font-size: 0.85rem; }

.profile-trigger { display: flex; align-items: center; gap: 8px; background: transparent; border: 1px solid var(--border-color, #e2e8f0); border-radius: 999px; padding: 4px 10px 4px 4px; cursor: pointer; color: inherit; }
.avatar { width: 28px; height: 28px; border-radius: 999px; background: #0e7a66; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 0.8rem; }
.profile-name { font-size: 0.84rem; font-weight: 600; }
.admin-content { flex: 1; padding: 24px; overflow-y: auto; }

.toast-stack { position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 100; }
.toast-item { background: #0a4d42; color: #fff; padding: 10px 16px; border-radius: 8px; font-size: 0.875rem; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2); }
.toast-item.error { background: #dc2626; }
.mobile-backdrop { display: none; }

@media (max-width: 900px) {
  .desktop-only, .quick-search { display: none; }
  .mobile-menu-btn { display: inline-flex; }
  .admin-sidebar { position: fixed; top: 0; left: 0; bottom: 0; transform: translateX(-100%); }
  .admin-sidebar.open { transform: translateX(0); }
  .mobile-backdrop { display: block; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.45); z-index: 35; }
}
.nav-item { position: relative; }
.sidebar-notif-dot {
  margin-left: auto;
  display: inline-grid;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  place-items: center;
  border-radius: 999px;
  color: #fff;
  background: #dc2626;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
}
.sidebar-collapsed .sidebar-notif-dot {
  position: absolute;
  top: 6px;
  right: 8px;
  min-width: 8px;
  width: 8px;
  height: 8px;
  padding: 0;
}
.sidebar-footer-link {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--admin-border, rgba(15, 23, 42, 0.1));
}
</style>
