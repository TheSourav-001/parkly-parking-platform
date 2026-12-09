<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppButton from '../components/common/AppButton.vue'
import ThemeToggle from '../components/common/ThemeToggle.vue'
import Icon from '../components/icons/Icon.vue'
import SpriteIcons from '../components/icons/SpriteIcons.vue'
import { exitOperatorPreview, isOperatorPreviewMode } from '../services/operatorPreview'
import logoUrl from '../assets/logo.png'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const sidebarOpen = ref(false)
const isLoggingOut = ref(false)
const isPreview = ref(isOperatorPreviewMode())

const pageTitle = computed(() => route.meta.pageTitle || 'Operator workspace')
const displayName = computed(() => isPreview.value ? 'Sample Operator' : authStore.userName || 'Operator')
const initials = computed(() => {
  const name = displayName.value
  return name.split(/\s+/).filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase()
})

const navigation = [
  { label: 'Overview', to: '/operator', icon: 'grid', exact: true },
  { label: 'My Facilities', to: '/operator/facilities', icon: 'building' },
  { label: 'Bookings', to: '/operator/bookings', icon: 'calendar' },
  { label: 'Reviews & Ratings', to: '/operator/reviews', icon: 'star' },
  { label: 'Live Occupancy', to: '/operator/occupancy', icon: 'car' },
  { label: 'Pricing & Availability', to: '/operator/availability', icon: 'sliders' },
  { label: 'Settings', to: '/operator/settings', icon: 'settings' },
]

function isActive(item) {
  return item.exact
    ? route.path === item.to
    : route.path === item.to || route.path.startsWith(`${item.to}/`)
}

function closeSidebar() {
  sidebarOpen.value = false
}

watch(() => route.path, closeSidebar)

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
        <div class="operator-avatar">{{ initials }}</div>
        <div class="operator-account-copy">
          <strong>{{ displayName }}</strong>
          <span>{{ isPreview ? 'Preview session' : 'Parking operator' }}</span>
        </div>
        <router-link v-if="!isPreview" to="/profile" class="account-settings-link" aria-label="Account and profile" title="Account and profile">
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
            <p class="operator-topbar-eyebrow">PARKLY OPERATOR</p>
            <h1>{{ pageTitle }}</h1>
          </div>
        </div>
        <div class="operator-topbar-actions">
          <span class="operator-live-status" :class="{ 'is-preview': isPreview }"><i /> {{ isPreview ? 'Preview data' : 'Workspace' }}</span>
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
  </div>
</template>

<style>
.operator-app {
  --operator-sidebar-width: 264px;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  color: var(--color-text);
  background: var(--color-bg);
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
  margin: 38px 11px 12px;
  color: var(--color-text-subtle);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .13em;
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
  place-items: center;
  border-radius: 11px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 12px;
  font-weight: 800;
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
  color: var(--color-text-muted) !important;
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
  gap: 17px;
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

  .operator-live-status {
    display: none;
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
