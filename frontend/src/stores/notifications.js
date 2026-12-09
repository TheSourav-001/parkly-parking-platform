import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../services/api'

export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref([])
  const unreadCount = ref(0)
  const loading = ref(false)
  const error = ref('')
  const preferences = ref({ in_app: true, email: true, sms: true })
  let pollTimer = null

  async function fetchNotifications(filter = 'all', page = 1) {
    loading.value = true
    error.value = ''
    try {
      const res = await api.get('/api/v1/notifications', { params: { filter, page } })
      const data = res.data?.data || []
      items.value = page === 1 ? data : [...items.value, ...data]
      unreadCount.value = res.data?.meta?.unread_count ?? 0
      return res.data
    } catch {
      error.value = 'Unable to load notifications.'
      return null
    } finally {
      loading.value = false
    }
  }

  async function markAsRead(id) {
    const res = await api.post(`/api/v1/notifications/${id}/read`)
    const target = items.value.find((n) => n.id === id)
    if (target) target.read_at = new Date().toISOString()
    unreadCount.value = res.data?.unread_count ?? Math.max(0, unreadCount.value - 1)
  }

  async function markAllAsRead() {
    await api.post('/api/v1/notifications/read-all')
    const now = new Date().toISOString()
    items.value.forEach((n) => {
      if (!n.read_at) n.read_at = now
    })
    unreadCount.value = 0
  }

  async function deleteNotification(id) {
    const res = await api.delete(`/api/v1/notifications/${id}`)
    items.value = items.value.filter((n) => n.id !== id)
    unreadCount.value = res.data?.unread_count ?? unreadCount.value
  }

  async function fetchPreferences() {
    try {
      const res = await api.get('/api/v1/notifications/preferences')
      if (res.data?.data) preferences.value = res.data.data
    } catch {
      // Keep defaults
    }
  }

  async function updatePreferences(nextPrefs) {
    const res = await api.put('/api/v1/notifications/preferences', nextPrefs)
    if (res.data?.data) preferences.value = res.data.data
    return preferences.value
  }

  function startPolling(intervalMs = 30000) {
    stopPolling()
    pollTimer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchNotifications('all', 1)
      }
    }, intervalMs)
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  return {
    items,
    unreadCount,
    loading,
    error,
    preferences,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    fetchPreferences,
    updatePreferences,
    startPolling,
    stopPolling,
  }
})

