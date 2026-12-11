<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useNotificationsStore } from '../stores/notifications'
import AppButton from '../components/common/AppButton.vue'
import ThemeToggle from '../components/common/ThemeToggle.vue'
import Icon from '../components/icons/Icon.vue'
import SpriteIcons from '../components/icons/SpriteIcons.vue'
import { exitOperatorPreview, isOperatorPreviewMode } from '../services/operatorPreview'
import logoUrl from '../assets/logo.png'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const notificationsStore = useNotificationsStore()
const sidebarOpen = ref(false)
const isLoggingOut = ref(false)
const isPreview = ref(isOperatorPreviewMode())
const isNotifOpen = ref(false)
const savedAvatar = ref('')

const pageTitle = computed(() => route.meta.pageTitle || 'Operator workspace')
const displayName = computed(() => isPreview.value ? 'Sample Operator' : authStore.userName || 'Operator')
const initials = computed(() => {
  const name = displayName.value
  return name.split(/\s+/).filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase()
})

function syncOperatorAvatar() {
  if (isPreview.value || !authStore.user) {
    savedAvatar.value = ''
    return
  }
  const uid = authStore.user.id || authStore.user.email || 'guest'
  try {
    savedAvatar.value = localStorage.getItem(`parkly_profile_avatar_${uid}`) || authStore.user.avatar || ''
  } catch {
    savedAvatar.value = authStore.user.avatar || ''
  }
}

function onAvatarUpdated(event) {
  savedAvatar.value = event?.detail || ''
}

function onDocumentClick(event) {
  if (!isNotifOpen.value) return
  if (!event.target?.closest?.('.operator-notif-wrap')) {
    isNotifOpen.value = false
  }
}

function toggleNotifDropdown() {
  isNotifOpen.value = !isNotifOpen.value
  if (isNotifOpen.value && !isPreview.value && authStore.isAuthenticated) {
    notificationsStore.fetchNotifications('all', 1)
  }
}

function handleNotificationClick(item) {
  notificationsStore.markAsRead(item.id)
  isNotifOpen.value = false
  if (item.data?.action_url) {
    router.push(item.data.action_url)
  }
}

watch(() => authStore.user, syncOperatorAvatar, { immediate: true })
watch(
  () => authStore.isAuthenticated,
  (loggedIn) => {
    if (!isPreview.value && loggedIn) {
      notificationsStore.fetchNotifications('all', 1)
      notificationsStore.startPolling(30000)
    } else {
      isNotifOpen.value = false
      notificationsStore.stopPolling()
    }
  },
  { immediate: true },
)

onMounted(() => {
  syncOperatorAvatar()
  window.addEventListener('parkly-avatar-updated', onAvatarUpdated)
  document.addEventListener('click', onDocumentClick)
})

onUnmounted(() => {
  window.removeEventListener('parkly-avatar-updated', onAvatarUpdated)
  document.removeEventListener('click', onDocumentClick)
  notificationsStore.stopPolling()
})

const navigation = [
  { label: 'Overview', to: '/operator', icon: 'grid', exact: true },
  { label: 'My Facilities', to: '/operator/facilities', icon: 'building' },
  { label: 'Bookings', to: '/operator/bookings', icon: 'calendar' },
  { label: 'Live Occupancy', to: '/operator/occupancy', icon: 'car' },
  { label: 'Pricing & Availability', to: '/operator/availability', icon: 'sliders' },
  { label: 'Settlements', to: '/operator/settlements', icon: 'wallet' },
  { label: 'Profile & Settings', to: '/operator/settings', icon: 'settings' },
]

function isActive(item) {
  return item.exact
    ? route.path === item.to
    : route.path === item.to || route.path.startsWith(`${item.to}/`)
}

function closeSidebar() {
  sidebarOpen.value = false
}

watch(() => route.path, () => {
  closeSidebar()
  isNotifOpen.value = false
})

async function logout() {
  if (isLoggingOut.value) return
  isLoggingOut.value = true
  if (isPreview.value) {
    exitOperatorPreview()
    await router.replace('/')
    return
  }
  await authStore.logout()
  await router.replace('/login')
}
</script>

<template>
  <div class="operator-app">
    <SpriteIcons />
    <button
      v-if="sidebarOpen"
      type="button"
      class="operator-sidebar-backdrop"
      aria-label="Close navigation"
      @click="closeSidebar"
    />

    <aside class="operator-sidebar" :class="{ 'is-open': sidebarOpen }">
      <router-link to="/operator" class="operator-brand" aria-label="Parkly operator overview">
        <img :src="logoUrl" alt="" class="operator-brand-mark" />
        <span class="operator-brand-name">Parkly<span>.</span></span>
        <span class="operator-brand-tag">OPERATOR</span>
      </router-link>

      <div class="operator-workspace-label">WORKSPACE</div>
      <nav class="operator-navigation" aria-label="Operator dashboard">
        <router-link
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          class="operator-nav-link"
          :class="{ 'is-active': isActive(item) }"
          :aria-current="isActive(item) ? 'page' : undefined"
        >
          <Icon :name="item.icon" />
          <span>{{ item.label }}</span>
          <Icon v-if="isActive(item)" name="arrow" class="nav-current-arrow" />
        </router-link>
      </nav>

      <div class="operator-workspace-label operator-workspace-label--secondary">PERSONAL &amp; SITE</div>
      <nav class="operator-navigation" aria-label="Quick navigation">
        <router-link
          v-if="!isPreview"
          to="/notifications"
          class="operator-nav-link"
          @click="closeSidebar"
        >
          <Icon name="bell" />
          <span>Notifications</span>
          <span v-if="notificationsStore.unreadCount > 0" class="sidebar-notif-dot" aria-label="Unread notifications">
            {{ notificationsStore.unreadCount > 99 ? '99+' : notificationsStore.unreadCount }}
          </span>
        </router-link>
        <router-link
          v-if="!isPreview"
          to="/profile"
          class="operator-nav-link"
          @click="closeSidebar"
        >
          <Icon name="user" />
          <span>Driver Profile &amp; Passes</span>
        </router-link>
        <router-link
          to="/"
          class="operator-nav-link"
          @click="closeSidebar"
        >
          <Icon name="home" />
          <span>Public Parking Map</span>
        </router-link>
      </nav>

      <div class="operator-sidebar-spacer" />

      <div class="operator-sidebar-help">
        <span class="help-icon"><Icon name="info" /></span>
        <strong>Need a hand?</strong>
        <p>Our team can help you get your facility set up.</p>
        <router-link to="/contact" @click="closeSidebar">
          Contact support <Icon name="arrow" />
        </router-link>
      </div>

      <div class="operator-sidebar-account">
        <div class="operator-avatar">
          <img v-if="savedAvatar" :src="savedAvatar" :alt="displayName" class="operator-avatar-img" />
          <span v-else>{{ initials }}</span>
        </div>
        <div class="operator-account-copy">
          <strong>{{ displayName }}</strong>
          <span>{{ isPreview ? 'Preview session' : 'Verified Operator' }}</span>
        </div>
        <router-link v-if="!isPreview" to="/operator/settings" class="account-settings-link" aria-label="Profile and settings" title="Profile & Settings">
          <Icon name="settings" />
        </router-link>
      </div>
      <AppButton
        variant="ghost"
        size="sm"
        block
        class="operator-logout"
        :loading="isLoggingOut"
        @click="logout"
      >
        <Icon name="logout" />
        Sign out
      </AppButton>
    </aside>

    <section class="operator-main">
      <header class="operator-topbar">
        <div class="operator-topbar-heading">
          <button
            type="button"
            class="operator-menu-button"
            aria-label="Open navigation"
            :aria-expanded="sidebarOpen"
            @click="sidebarOpen = !sidebarOpen"
          >
            <Icon name="menu" />
          </button>
          <div>
            <p class="operator-topbar-eyebrow">PARKLY OPERATOR CONSOLE</p>
            <h1>{{ pageTitle }}</h1>
          </div>
        </div>
        <div class="operator-topbar-actions">
          <span class="operator-live-status" :class="{ 'is-preview': isPreview }">
            <i /> {{ isPreview ? 'Preview data' : 'Live DB Sync' }}
          </span>

          <router-link to="/" class="operator-topbar-pill" title="Return to public Parkly website">
            <Icon name="home" />
            <span>Public Site</span>
          </router-link>

          <div v-if="!isPreview && authStore.isAuthenticated" class="operator-notif-wrap">
            <button
              type="button"
              class="operator-icon-btn"
              aria-label="Notifications"
              title="Notifications"
              @click.stop="toggleNotifDropdown"
            >
              <Icon name="bell" />
              <span v-if="notificationsStore.unreadCount > 0" class="operator-notif-badge">
                {{ notificationsStore.unreadCount > 9 ? '9+' : notificationsStore.unreadCount }}
              </span>
            </button>

            <div v-if="isNotifOpen" class="operator-notif-popover" role="dialog" aria-label="Operator notifications">
              <div class="operator-notif-head">
                <strong>Notifications</strong>
                <button
                  v-if="notificationsStore.unreadCount > 0"
                  type="button"
                  class="operator-notif-mark"
                  @click="notificationsStore.markAllAsRead()"
                >
                  Mark all read
                </button>
              </div>

              <div v-if="!notificationsStore.items.length" class="operator-notif-empty">
                No recent notifications.
              </div>
              <ul v-else class="operator-notif-list">
                <li
                  v-for="item in notificationsStore.items.slice(0, 5)"
                  :key="item.id"
                  class="operator-notif-item"
                  :class="{ 'is-unread': !item.read_at }"
                  @click="handleNotificationClick(item)"
                >
                  <strong>{{ item.data?.title || 'Parkly Alert' }}</strong>
                  <p>{{ item.data?.message || '' }}</p>
                </li>
              </ul>

              <router-link to="/notifications" class="operator-notif-all" @click="isNotifOpen = false">
                View all notifications <Icon name="arrow" />
              </router-link>
            </div>
          </div>

          <ThemeToggle />
        </div>
      </header>

      <div v-if="isPreview" class="operator-preview-banner" role="status">
        <Icon name="info" />
        <span><strong>Development preview.</strong> Sample data only; edits are disabled and will not be saved.</span>
        <button type="button" @click="logout">Exit preview</button>
      </div>

      <main class="operator-page-content">
        <router-view />
      </main>
      <footer class="operator-footer">
        <span>© 2026 Parkly Technologies</span>
        <span>Parking, made simpler.</span>
      </footer>
    </section>

    <!-- Mobile Bottom Navigation (<= 767px) -->
    <nav class="operator-bottom-nav" aria-label="Mobile operator navigation">
      <router-link
        v-for="item in navigation.slice(0, 4)"
        :key="`mob-${item.to}`"
        :to="item.to"
        class="operator-bottom-link"
        :class="{ 'is-active': isActive(item) }"
      >
        <Icon :name="item.icon" />
        <span>{{ item.label.replace('My ', '').replace('Live ', '') }}</span>
      </router-link>
      <router-link
        to="/operator/settings"
        class="operator-bottom-link"
        :class="{ 'is-active': isActive({ to: '/operator/settings' }) }"
      >
        <Icon name="settings" />
        <span>Settings</span>
      </router-link>
    </nav>
  </div>
</template>

<style>
.operator-app {
  --operator-sidebar-width: 264px;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  color: var(--color-text);
  background: transparent;
  font-family: var(--font-sans);
}

.operator-sidebar {
  position: fixed;
  z-index: 50;
  inset: 0 auto 0 0;
  display: flex;
  flex-direction: column;
  width: var(--operator-sidebar-width);
  padding: 27px 19px 18px;
  border-right: 1px solid var(--color-border);
  background: var(--color-surface);
}

.operator-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 48px;
  padding: 0 10px;
  color: var(--color-text);
  text-decoration: none;
}

.operator-brand-mark {
  width: 35px;
  height: 35px;
  object-fit: contain;
}

.operator-brand-name {
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -1.2px;
}

.operator-brand-name span {
  color: var(--color-primary);
}

.operator-brand-tag {
  align-self: center;
  margin: 3px 0 0 auto;
  padding: 4px 7px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  color: var(--color-text-muted);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .08em;
}

.operator-workspace-label {
  margin: 30px 11px 10px;
  color: var(--color-text-subtle);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .13em;
}

.operator-workspace-label--secondary {
  margin-top: 22px;
}

.operator-navigation {
  display: grid;
  gap: 5px;
}

.operator-nav-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 46px;
  padding: 0 12px;
  border-radius: 10px;
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color .18s ease, color .18s ease;
}

.operator-nav-link > .parkly-sprite-icon {
  width: 18px;
  height: 18px;
}

.operator-nav-link:hover {
  color: var(--color-primary);
  background: var(--color-surface-subtle);
}

.operator-nav-link.is-active {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.operator-nav-link.is-active::before {
  position: absolute;
  left: 0;
  width: 3px;
  height: 22px;
  border-radius: 0 4px 4px 0;
  background: var(--color-primary);
  content: '';
}

.operator-nav-link .nav-current-arrow {
  width: 15px;
  height: 15px;
  margin-left: auto;
  transform: rotate(180deg);
}

.operator-sidebar-spacer {
  flex: 1;
  min-height: 24px;
}

.operator-sidebar-help {
  margin: 10px 0 18px;
  padding: 15px;
  border: 1px solid var(--color-border);
  border-radius: 13px;
  background: var(--color-surface-subtle);
}

.operator-sidebar-help .help-icon {
  display: grid;
  width: 27px;
  height: 27px;
  margin-bottom: 11px;
  place-items: center;
  border-radius: 8px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.operator-sidebar-help .help-icon .parkly-sprite-icon {
  width: 15px;
}

.operator-sidebar-help strong {
  font-size: 12px;
}

.operator-sidebar-help p {
  margin: 6px 0 10px;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.55;
}

.operator-sidebar-help a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.operator-sidebar-help a .parkly-sprite-icon {
  width: 14px;
}

.operator-sidebar-account {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px 3px 12px;
  border-top: 1px solid var(--color-border);
}

.operator-avatar {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  overflow: hidden;
  place-items: center;
  border-radius: 11px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 12px;
  font-weight: 800;
}

.operator-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.operator-account-copy {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.operator-account-copy strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.operator-account-copy span {
  color: var(--color-text-muted);
  font-size: 10px;
}

.account-settings-link {
  display: grid;
  width: 31px;
  height: 31px;
  margin-left: auto;
  place-items: center;
  border-radius: 8px;
  color: var(--color-text-muted);
}

.account-settings-link:hover {
  color: var(--color-primary);
  background: var(--color-surface-subtle);
}

.account-settings-link .parkly-sprite-icon {
  width: 17px;
}

.operator-logout {
  justify-content: flex-start !important;
  gap: 10px !important;
  border: 1px solid rgba(220, 38, 38, .45) !important;
  color: #dc2626 !important;
  background: rgba(220, 38, 38, .04) !important;
}

.operator-logout:hover {
  border-color: #dc2626 !important;
  background: rgba(220, 38, 38, .1) !important;
}

.operator-logout .parkly-sprite-icon {
  width: 17px;
}

.operator-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 100vh;
  min-height: 100dvh;
  margin-left: var(--operator-sidebar-width);
}

.operator-topbar {
  position: sticky;
  z-index: 20;
  top: 0;
  display: flex;
  min-height: 85px;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 15px clamp(22px, 4vw, 56px);
  border-bottom: 1px solid var(--color-border);
  background: color-mix(in srgb, var(--color-bg) 92%, transparent);
  backdrop-filter: blur(14px);
}

.operator-topbar-heading,
.operator-topbar-actions {
  display: flex;
  align-items: center;
}

.operator-topbar-heading {
  gap: 13px;
}

.operator-topbar-eyebrow {
  margin: 0 0 3px;
  color: var(--color-text-subtle);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .13em;
}

.operator-topbar h1 {
  margin: 0;
  font-size: clamp(17px, 2vw, 21px);
  font-weight: 750;
  letter-spacing: -.025em;
}

.operator-topbar-actions {
  gap: 12px;
}

.operator-topbar-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 13px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-text);
  background: var(--color-surface);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: border-color .18s ease, color .18s ease, background-color .18s ease;
}

.operator-topbar-pill:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.operator-topbar-pill .parkly-sprite-icon {
  width: 15px;
  height: 15px;
}

.operator-notif-wrap {
  position: relative;
}

.operator-icon-btn {
  position: relative;
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  color: var(--color-text);
  background: var(--color-surface);
  cursor: pointer;
  transition: border-color .18s ease, color .18s ease;
}

.operator-icon-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.operator-icon-btn .parkly-sprite-icon {
  width: 17px;
  height: 17px;
}

.operator-notif-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  display: grid;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  place-items: center;
  border: 2px solid var(--color-bg);
  border-radius: 999px;
  color: #fff;
  background: var(--color-danger, #dc2626);
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}

.operator-notif-popover {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 60;
  width: min(340px, calc(100vw - 32px));
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.operator-notif-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 15px;
  border-bottom: 1px solid var(--color-border);
  font-size: 13px;
}

.operator-notif-mark {
  padding: 0;
  border: 0;
  color: var(--color-primary);
  background: transparent;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.operator-notif-empty {
  padding: 22px 16px;
  color: var(--color-text-muted);
  font-size: 12px;
  text-align: center;
}

.operator-notif-list {
  margin: 0;
  padding: 0;
  max-height: 280px;
  overflow-y: auto;
  list-style: none;
}

.operator-notif-item {
  display: grid;
  gap: 4px;
  padding: 11px 15px;
  border-bottom: 1px solid var(--color-border);
  cursor: pointer;
  transition: background-color .15s ease;
}

.operator-notif-item:hover {
  background: var(--color-surface-subtle);
}

.operator-notif-item.is-unread {
  background: color-mix(in srgb, var(--color-primary) 7%, var(--color-surface));
}

.operator-notif-item strong {
  font-size: 12px;
}

.operator-notif-item p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.45;
}

.operator-notif-all {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 11px 15px;
  color: var(--color-primary);
  background: var(--color-surface-subtle);
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.operator-notif-all .parkly-sprite-icon {
  width: 13px;
}

.operator-live-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 600;
}

.operator-live-status i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #16a34a;
  box-shadow: 0 0 0 3px rgba(22, 163, 74, .12);
}

.operator-live-status.is-preview i {
  background: #d97706;
  box-shadow: 0 0 0 3px rgba(217, 119, 6, .13);
}

.operator-preview-banner {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 18px clamp(22px, 4vw, 56px) 0;
  padding: 12px 15px;
  border: 1px solid color-mix(in srgb, #d97706 28%, var(--color-border));
  border-radius: 12px;
  color: var(--color-text);
  background: color-mix(in srgb, #d97706 8%, var(--color-surface));
  font-size: 12px;
  line-height: 1.5;
}

.operator-preview-banner > .parkly-sprite-icon {
  width: 17px;
  flex: 0 0 17px;
  color: color-mix(in srgb, #b45309 76%, var(--color-text));
}

.operator-preview-banner button {
  flex: 0 0 auto;
  margin-left: auto;
  padding: 5px 8px;
  border: 0;
  border-radius: 7px;
  color: color-mix(in srgb, #92400e 76%, var(--color-text));
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.operator-preview-banner button:hover {
  background: color-mix(in srgb, #d97706 12%, transparent);
}

.operator-menu-button {
  display: none;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  color: var(--color-text);
  background: var(--color-surface);
}

.operator-menu-button .parkly-sprite-icon {
  width: 18px;
}

.operator-page-content {
  width: min(100%, 1500px);
  flex: 1;
  margin: 0 auto;
  padding: clamp(22px, 3.5vw, 45px) clamp(22px, 4vw, 56px) 32px;
}

.operator-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 15px clamp(22px, 4vw, 56px) 22px;
  color: var(--color-text-subtle);
  font-size: 10px;
}

.operator-sidebar-backdrop {
  display: none;
}

@media (max-width: 900px) {
  .operator-menu-button {
    display: grid;
  }

  .operator-sidebar {
    transform: translateX(-105%);
    transition: transform .22s ease;
    box-shadow: var(--shadow-lg);
  }

  .operator-sidebar.is-open {
    transform: translateX(0);
  }

  .operator-sidebar-backdrop {
    position: fixed;
    z-index: 45;
    inset: 0;
    display: block;
    border: 0;
    background: rgba(15, 23, 42, .42);
  }

  .operator-main {
    margin-left: 0;
  }
}

@media (max-width: 560px) {
  .operator-topbar {
    min-height: 72px;
    padding: 12px 16px;
  }

  .operator-topbar-actions {
    gap: 9px;
  }

  .operator-live-status,
  .operator-topbar-pill span {
    display: none;
  }

  .operator-topbar-pill {
    width: 36px;
    padding: 0;
    justify-content: center;
  }

  .operator-page-content {
    padding: 23px 15px;
  }

  .operator-preview-banner {
    align-items: flex-start;
    flex-wrap: wrap;
    margin: 14px 15px 0;
    padding: 11px 12px;
  }

  .operator-preview-banner button {
    margin-left: 27px;
  }

  .operator-footer {
    padding: 14px 16px 18px;
    font-size: 9px;
  }
}
</style>

<style>
/* =====================================================================
   PARKLY OPERATOR CONSOLE — DESIGN SYSTEM LAYER
   Shared tokens + component normalisation for every /operator/* page.
   HCI principles applied: consistent hierarchy, 44px touch targets,
   visible focus states, AA contrast, reduced motion support.
   ===================================================================== */
.operator-app {
  --ops-radius-lg: 18px;
  --ops-radius-md: 13px;
  --ops-radius-sm: 10px;
  --ops-shadow: 0 1px 2px rgba(10, 40, 34, .04), 0 8px 24px rgba(10, 40, 34, .06);
  --ops-shadow-hover: 0 2px 4px rgba(10, 40, 34, .05), 0 14px 32px rgba(10, 40, 34, .09);
  --ops-ring: 0 0 0 3px color-mix(in srgb, var(--color-primary) 35%, transparent);
  font-size: 14px;
}

/* ---------- Sidebar ---------- */
.operator-app .operator-sidebar {
  padding: 22px 16px 16px;
  overflow-y: auto;
  background: color-mix(in srgb, var(--color-surface) 96%, transparent);
  backdrop-filter: blur(12px);
}
.operator-app .operator-brand { padding: 0 8px 18px; border-bottom: 1px solid var(--color-border); }
.operator-app .operator-workspace-label { margin: 22px 12px 8px; font-size: 10.5px; letter-spacing: .14em; }
.operator-app .operator-nav-link {
  min-height: 44px;
  font-size: 13.5px;
  font-weight: 600;
  border-radius: 11px;
}
.operator-app .operator-nav-link > .parkly-sprite-icon:first-child {
  width: 32px;
  height: 32px;
  padding: 7px;
  border-radius: 9px;
  background: var(--color-surface-subtle);
  transition: background-color .15s ease, color .15s ease;
}
.operator-app .operator-nav-link.is-active > .parkly-sprite-icon:first-child { color: #fff; background: var(--color-primary); }
.operator-app .operator-nav-link.is-active { font-weight: 700; }
.sidebar-notif-dot {
  margin-left: auto;
  display: inline-grid;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  place-items: center;
  border-radius: 999px;
  color: #fff;
  background: #dc2626;
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1;
}
.operator-app .operator-nav-link:focus-visible { outline: none; box-shadow: var(--ops-ring); }
.operator-app .operator-sidebar-help { border-radius: var(--ops-radius-md); background: linear-gradient(160deg, var(--color-primary-light), var(--color-surface-subtle)); }
.operator-app .operator-sidebar-help strong { font-size: 13px; }
.operator-app .operator-sidebar-help p { font-size: 12px; }
.operator-app .operator-sidebar-help a { font-size: 12px; }
.operator-app .operator-sidebar-account { padding: 14px 6px 10px; }
.operator-app .operator-account-copy strong { font-size: 13px; }
.operator-app .operator-account-copy span { font-size: 11.5px; color: var(--color-success); font-weight: 600; }
.operator-app .operator-avatar { width: 40px; height: 40px; flex-basis: 40px; border-radius: 12px; }

/* ---------- Topbar ---------- */
.operator-app .operator-topbar { min-height: 76px; background: color-mix(in srgb, var(--color-surface) 82%, transparent); }
.operator-app .operator-topbar-eyebrow { font-size: 10.5px; color: var(--color-primary); }
.operator-app .operator-topbar h1 { font-size: clamp(18px, 2vw, 22px); }
.operator-app .operator-icon-btn,
.operator-app .operator-topbar-pill { min-height: 40px; height: 40px; }
.operator-app .operator-icon-btn { width: 40px; }
.operator-app .operator-live-status { padding: 6px 11px; border: 1px solid var(--color-border); border-radius: 999px; background: var(--color-surface); font-size: 12px; }

/* ---------- Page container ---------- */
.operator-app .operator-page-content { max-width: 1440px; font-size: 14px; }

/* ---------- Typography normalisation ---------- */
.operator-app .operator-page-content .eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .12em;
  color: var(--color-primary);
}
.operator-app .operator-page-content .muted-copy { font-size: 14px; line-height: 1.55; color: var(--color-text-muted); }
.operator-app .operator-page-content .page-heading-row h2,
.operator-app .operator-page-content .page-heading h2,
.operator-app .operator-page-content .page-intro h2 {
  font-size: clamp(24px, 2.8vw, 30px);
  font-weight: 750;
  letter-spacing: -.025em;
  line-height: 1.15;
}
.operator-app .operator-page-content h3 { letter-spacing: -.01em; }

/* ---------- Unified surfaces ---------- */
.operator-app .operator-page-content .surface-panel,
.operator-app .operator-page-content .metric-card,
.operator-app .operator-page-content .collection-panel,
.operator-app .operator-page-content .facility-card,
.operator-app .operator-page-content .summary-card,
.operator-app .operator-page-content .breakdown-panel,
.operator-app .operator-page-content .occupancy-dashboard-panel,
.operator-app .operator-page-content .vehicle-management-card,
.operator-app .operator-page-content .history-panel,
.operator-app .operator-page-content .filter-panel,
.operator-app .operator-page-content .table-shell,
.operator-app .operator-page-content .selected-facility-banner,
.operator-app .operator-page-content .rate-editor,
.operator-app .operator-page-content .availability-editor {
  border: 1px solid var(--color-border);
  border-radius: var(--ops-radius-lg);
  background: var(--color-surface);
  box-shadow: var(--ops-shadow);
}
.operator-app .operator-page-content .facility-card,
.operator-app .operator-page-content .metric-card,
.operator-app .operator-page-content .summary-card {
  transition: box-shadow .18s ease, transform .18s ease, border-color .18s ease;
}
.operator-app .operator-page-content .facility-card:hover,
.operator-app .operator-page-content .metric-card:hover,
.operator-app .operator-page-content .summary-card:hover {
  border-color: color-mix(in srgb, var(--color-primary) 30%, var(--color-border));
  box-shadow: var(--ops-shadow-hover);
  transform: translateY(-2px);
}

/* ---------- Tables ---------- */
.operator-app .operator-page-content table { font-size: 13.5px; }
.operator-app .operator-page-content thead th {
  padding-block: 12px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: .06em;
  text-transform: uppercase;
}
.operator-app .operator-page-content tbody tr { transition: background-color .12s ease; }
.operator-app .operator-page-content tbody tr:hover { background: color-mix(in srgb, var(--color-primary) 5%, var(--color-surface)); }
.operator-app .operator-page-content tbody td { padding-block: 13px; }

/* ---------- Status pills ---------- */
.operator-app .operator-page-content .status-pill,
.operator-app .operator-page-content .facility-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  text-transform: capitalize;
}

/* ---------- Form controls ---------- */
.operator-app .operator-page-content select,
.operator-app .operator-page-content .compact-select,
.operator-app .operator-page-content .search-box input {
  min-height: 42px;
  border-radius: var(--ops-radius-sm);
  font-size: 13.5px;
}
.operator-app .operator-page-content :is(input, select, textarea, button, a):focus-visible {
  outline: none;
  box-shadow: var(--ops-ring);
}

/* ---------- Banners ---------- */
.operator-app .operator-page-content .preview-data-banner,
.operator-app .operator-page-content .notice-banner,
.operator-app .operator-page-content .occupancy-notice {
  border-radius: var(--ops-radius-md);
  font-size: 13px;
}

/* Mobile Bottom Navigation */
.operator-bottom-nav {
  display: none;
}

@media (max-width: 767px) {
  .operator-bottom-nav {
    position: fixed;
    z-index: 45;
    inset: auto 0 0 0;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 2px;
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--color-border);
    background: color-mix(in srgb, var(--color-surface) 94%, transparent);
    backdrop-filter: blur(14px);
    box-shadow: 0 -6px 24px rgba(10, 40, 34, .08);
  }

  .operator-bottom-link {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 48px;
    padding: 4px 2px;
    border-radius: 10px;
    color: var(--color-text-muted);
    font-size: 10px;
    font-weight: 600;
    text-decoration: none;
    transition: color .15s ease, background-color .15s ease;
  }

  .operator-bottom-link .parkly-sprite-icon {
    width: 18px;
    height: 18px;
  }

  .operator-bottom-link.is-active {
    color: var(--color-primary);
    background: var(--color-primary-light);
    font-weight: 700;
  }

  .operator-app .operator-page-content {
    padding: 16px 12px 24px;
  }

  .operator-app .operator-footer {
    padding-bottom: 84px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .operator-app *, .operator-app *::before, .operator-app *::after {
    transition-duration: 0s !important;
    animation-duration: 0s !important;
  }
}
</style>
