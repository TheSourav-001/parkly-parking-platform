import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useNotificationsStore } from '../stores/notifications'
import api from '../services/api'

describe('Notifications Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('fetches notifications and tracks unread count', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        data: [{ id: 'n1', data: { title: 'Booking Confirmed' }, read_at: null }],
        meta: { unread_count: 1 },
      },
    })

    const store = useNotificationsStore()
    await store.fetchNotifications()
    expect(store.items).toHaveLength(1)
    expect(store.unreadCount).toBe(1)
  })

  it('marks all notifications as read', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { unread_count: 0 } })
    const store = useNotificationsStore()
    store.items = [{ id: 'n1', read_at: null }]
    store.unreadCount = 1

    await store.markAllAsRead()
    expect(store.unreadCount).toBe(0)
    expect(store.items[0].read_at).toBeTruthy()
  })
})

