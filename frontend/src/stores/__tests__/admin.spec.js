import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAdminStore } from '../admin';
import api from '../../services/api';

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('useAdminStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('fetches overview and populates unread notifications', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        data: {
          kpis: { users: { total: 10 } },
          unread_notifications: [{ id: 1, title: 'Alert', read_at: null }],
        },
      },
    });

    const store = useAdminStore();
    await store.fetchOverview('7d');

    expect(api.get).toHaveBeenCalledWith('/api/v1/admin/overview?period=7d');
    expect(store.overview.kpis.users.total).toBe(10);
    expect(store.unreadNotificationsCount).toBe(1);
  });

  it('toggles facility verification and updates local state', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        message: 'Facility verified.',
        data: { id: 5, is_verified: true },
      },
    });

    const store = useAdminStore();
    store.facilities = [{ id: 5, name: 'Gulshan Hub', is_verified: false }];

    await store.toggleVerifyFacility(5);

    expect(store.facilities[0].is_verified).toBe(true);
    expect(store.toasts.length).toBe(1);
  });
});
