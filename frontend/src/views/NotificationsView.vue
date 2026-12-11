<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useNotificationsStore } from '../stores/notifications'

const router = useRouter()
const store = useNotificationsStore()
const activeFilter = ref('all')
const prefsSaved = ref(false)

async function switchFilter(filter) {
  activeFilter.value = filter
  await store.fetchNotifications(filter, 1)
}

async function handleOpen(notif) {
  if (!notif.read_at) {
    await store.markAsRead(notif.id)
  }
  const url = notif.data?.action_url
  if (url) {
    router.push(url)
  }
}

async function savePrefs() {
  await store.updatePreferences({ ...store.preferences })
  prefsSaved.value = true
  setTimeout(() => {
    prefsSaved.value = false
  }, 2000)
}

onMounted(() => {
  store.fetchNotifications('all', 1)
  store.fetchPreferences()
  store.startPolling(30000)
})

onUnmounted(() => {
  store.stopPolling()
})
</script>

<template>
  <main class="notif-page">
    <div class="notif-wrap">
      <header class="notif-header">
        <div>
          <h1>Notifications</h1>
          <p class="notif-sub">Stay updated on bookings, payments, and account activity.</p>
        </div>
        <button
          v-if="store.unreadCount > 0"
          type="button"
          class="btn-mark-all"
          @click="store.markAllAsRead()"
        >
          Mark all as read ({{ store.unreadCount }})
        </button>
      </header>

      <div class="notif-grid">
        <section class="notif-card">
          <div class="notif-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              :aria-selected="activeFilter === 'all'"
              class="notif-tab"
              :class="{ active: activeFilter === 'all' }"
              @click="switchFilter('all')"
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeFilter === 'unread'"
              class="notif-tab"
              :class="{ active: activeFilter === 'unread' }"
              @click="switchFilter('unread')"
            >
              Unread ({{ store.unreadCount }})
            </button>
          </div>

          <div v-if="store.loading && !store.items.length" class="notif-state">
            Loading notifications...
          </div>
          <div v-else-if="store.error" class="notif-state is-error">
            {{ store.error }}
          </div>
          <div v-else-if="!store.items.length" class="notif-state">
            You have no notifications yet.
          </div>

          <ul v-else class="notif-list">
            <li
              v-for="item in store.items"
              :key="item.id"
              class="notif-item"
              :class="{ 'is-unread': !item.read_at }"
            >
              <div class="notif-body" @click="handleOpen(item)">
                <strong>{{ item.data?.title || 'Parkly Update' }}</strong>
                <p>{{ item.data?.message || '' }}</p>
                <small>{{ item.created_at }}</small>
              </div>
              <div class="notif-actions">
                <button
                  v-if="!item.read_at"
                  type="button"
                  class="btn-sm"
                  @click="store.markAsRead(item.id)"
                >
                  Read
                </button>
                <button
                  type="button"
                  class="btn-sm is-danger"
                  @click="store.deleteNotification(item.id)"
                >
                  Delete
                </button>
              </div>
            </li>
          </ul>
        </section>

        <aside class="notif-card prefs-card">
          <h2>Channel Preferences</h2>
          <p class="notif-sub">Choose how you want to receive Parkly alerts.</p>
          <label class="pref-row">
            <input v-model="store.preferences.in_app" type="checkbox" />
            <span>In-App Notifications</span>
          </label>
          <label class="pref-row">
            <input v-model="store.preferences.email" type="checkbox" />
            <span>Email Notifications</span>
          </label>
          <label class="pref-row">
            <input v-model="store.preferences.sms" type="checkbox" />
            <span>SMS Alerts (Verified Phone)</span>
          </label>
          <button type="button" class="btn-save-prefs" @click="savePrefs">
            {{ prefsSaved ? 'Saved!' : 'Save Preferences' }}
          </button>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.notif-page {
  min-height: 80vh;
  padding: 28px 20px 48px;
  background: transparent;
  color: var(--color-text, #0f1f1b);
}
.notif-wrap {
  max-width: 1040px;
  margin: 0 auto;
  display: grid;
  gap: 20px;
}
.notif-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.notif-header h1 {
  margin: 0;
  font-size: 26px;
}
.notif-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}
.notif-grid {
  display: grid;
  grid-template-columns: 1.6fr 0.9fr;
  gap: 18px;
  align-items: start;
}
.notif-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: var(--card-radius);
  padding: 20px;
  box-shadow: var(--card-shadow);
}
.notif-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}
.notif-tab {
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: transparent;
  color: var(--color-text-muted, #5b6b66);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.notif-tab.active {
  background: #0e7a66;
  border-color: #0e7a66;
  color: #ffffff;
}
.notif-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}
.notif-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: var(--color-surface-subtle, #f8fafc);
}
.notif-item.is-unread {
  border-left: 3px solid #11a583;
}
.notif-body {
  cursor: pointer;
  flex: 1;
}
.notif-body p {
  margin: 4px 0;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}
.notif-body small {
  font-size: 11px;
  color: var(--color-text-muted, #64748b);
}
.notif-actions {
  display: flex;
  gap: 6px;
}
.btn-sm {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--color-border, #cbd5e1);
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f172a);
  font-size: 12px;
  cursor: pointer;
}
.btn-sm.is-danger {
  color: #dc2626;
}
.btn-mark-all,
.btn-save-prefs {
  padding: 9px 16px;
  border-radius: 10px;
  border: none;
  background: #0e7a66;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.prefs-card {
  display: grid;
  gap: 12px;
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
}
.prefs-card h2 {
  margin: 0;
  font-size: 17px;
}
.pref-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  cursor: pointer;
}
.notif-state {
  padding: 24px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-muted, #5b6b66);
}
.notif-state.is-error {
  color: #dc2626;
}
@media (max-width: 820px) {
  .notif-grid {
    grid-template-columns: 1fr;
  }
}
</style>

