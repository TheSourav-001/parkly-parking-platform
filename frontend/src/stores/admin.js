import { defineStore } from 'pinia';
import api from '../services/api';

export const useAdminStore = defineStore('admin', {
  state: () => ({
    overview: null,
    overviewLoading: false,
    overviewError: null,
    facilities: [],
    facilitiesMeta: null,
    vehicleTypes: [],
    locations: [],
    bookings: [],
    bookingsMeta: null,
    payments: [],
    paymentsMeta: null,
    users: [],
    usersMeta: null,
    enquiries: [],
    enquiriesMeta: null,
    reviews: [],
    reviewsMeta: null,
    contactMessages: [],
    subscribers: [],
    auditLogs: [],
    auditLogsMeta: null,
    notifications: [],
    profile: null,
    profileAuditLogs: [],
    toasts: [],
  }),

  getters: {
    unreadNotificationsCount: (state) =>
      state.notifications.filter((n) => !n.read_at).length,
  },

  actions: {
    notify(message, type = 'success') {
      const id = Date.now() + Math.random();
      this.toasts.push({ id, message, type });
      setTimeout(() => {
        this.toasts = this.toasts.filter((t) => t.id !== id);
      }, 3500);
    },

    async fetchOverview(period = '7d') {
      if (!this.overview) {
        this.overviewLoading = true;
      }
      this.overviewError = null;
      try {
        const res = await api.get(`/api/v1/admin/overview?period=${period}`);
        this.overview = res.data.data;
        if (res.data.data?.unread_notifications) {
          this.notifications = res.data.data.unread_notifications;
        }
      } catch (err) {
        this.overviewError = err.response?.data?.message || 'Failed to load overview.';
      } finally {
        this.overviewLoading = false;
      }
    },

    async fetchFacilities(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/facilities', { params });
        this.facilities = res.data.data.data || [];
        this.facilitiesMeta = res.data.data;
        return res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load facilities.', 'error');
      }
    },

    async createFacility(payload) {
      const res = await api.post('/api/v1/admin/facilities', payload);
      this.notify('Facility created successfully.');
      return res.data.data;
    },

    async updateFacility(id, payload) {
      const res = await api.put(`/api/v1/admin/facilities/${id}`, payload);
      this.notify('Facility updated.');
      return res.data.data;
    },

    async deleteFacility(id) {
      await api.delete(`/api/v1/admin/facilities/${id}`);
      this.facilities = this.facilities.filter((f) => f.id !== id);
      this.notify('Facility deleted.');
    },

    async toggleVerifyFacility(id) {
      const res = await api.post(`/api/v1/admin/facilities/${id}/verify`);
      const updated = res.data.data;
      const idx = this.facilities.findIndex((f) => f.id === id);
      if (idx !== -1) this.facilities[idx] = { ...this.facilities[idx], is_verified: updated.is_verified };
      this.notify(res.data.message);
      return updated;
    },

    async syncFacilityRates(id, rates) {
      const res = await api.put(`/api/v1/admin/facilities/${id}/rates`, { rates });
      this.notify('Rates updated & cache cleared.');
      return res.data.data;
    },

    async syncFacilityAvailability(id, availabilities) {
      const res = await api.put(`/api/v1/admin/facilities/${id}/availability`, { availabilities });
      this.notify('Availability updated & cache cleared.');
      return res.data.data;
    },

    async fetchVehicleTypes() {
      const res = await api.get('/api/v1/admin/vehicle-types');
      this.vehicleTypes = res.data.data || [];
    },

    async createVehicleType(payload) {
      const res = await api.post('/api/v1/admin/vehicle-types', payload);
      this.vehicleTypes.push(res.data.data);
      this.notify('Vehicle category added.');
    },

    async toggleVehicleType(id) {
      const res = await api.post(`/api/v1/admin/vehicle-types/${id}/toggle`);
      const idx = this.vehicleTypes.findIndex((v) => v.id === id);
      if (idx !== -1) this.vehicleTypes[idx] = res.data.data;
      this.notify('Vehicle category status updated.');
    },

    async fetchLocations(search = '') {
      const res = await api.get('/api/v1/admin/locations', { params: { search } });
      this.locations = res.data.data || [];
    },

    async createLocation(payload) {
      const res = await api.post('/api/v1/admin/locations', payload);
      this.locations.push(res.data.data);
      this.notify('Location added.');
    },

    async fetchBookings(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/bookings', { params });
        this.bookings = res.data.data.data || [];
        this.bookingsMeta = res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load bookings.', 'error');
      }
    },

    async updateBookingStatus(id, status) {
      const res = await api.patch(`/api/v1/admin/bookings/${id}/status`, { status });
      const idx = this.bookings.findIndex((b) => b.id === id);
      if (idx !== -1) this.bookings[idx] = res.data.data;
      this.notify(`Booking marked as ${status}.`);
    },

    async fetchPayments(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/payments', { params });
        this.payments = res.data.data.data || [];
        this.paymentsMeta = res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load payments.', 'error');
      }
    },

    async fetchUsers(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/users', { params });
        this.users = res.data.data.data || [];
        this.usersMeta = res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load users.', 'error');
      }
    },

    async updateUserRole(id, role) {
      const res = await api.patch(`/api/v1/admin/users/${id}/role`, { role });
      const idx = this.users.findIndex((u) => u.id === id);
      if (idx !== -1) this.users[idx] = { ...this.users[idx], role: res.data.data.role };
      this.notify(`User role changed to ${role}.`);
    },

    async toggleUserStatus(id) {
      const res = await api.post(`/api/v1/admin/users/${id}/toggle-status`);
      const idx = this.users.findIndex((u) => u.id === id);
      if (idx !== -1) this.users[idx] = { ...this.users[idx], is_active: res.data.data.is_active };
      this.notify(res.data.message);
    },

    async fetchEnquiries(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/enquiries', { params });
        this.enquiries = res.data.data.data || [];
        this.enquiriesMeta = res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load enquiries.', 'error');
      }
    },

    async updateEnquiry(id, payload) {
      const res = await api.patch(`/api/v1/admin/enquiries/${id}`, payload);
      const idx = this.enquiries.findIndex((e) => e.id === id);
      if (idx !== -1) this.enquiries[idx] = res.data.data;
      this.notify(res.data.message);
    },

    async fetchReviews(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/reviews', { params });
        this.reviews = res.data.data.data || [];
        this.reviewsMeta = res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load reviews.', 'error');
      }
    },

    async updateReviewStatus(id, status) {
      const res = await api.patch(`/api/v1/admin/reviews/${id}/status`, { status });
      const idx = this.reviews.findIndex((r) => r.id === id);
      if (idx !== -1) this.reviews[idx] = { ...this.reviews[idx], status: res.data.data.status };
      this.notify(`Review marked as ${status}.`);
    },

    async deleteReview(id) {
      await api.delete(`/api/v1/admin/reviews/${id}`);
      this.reviews = this.reviews.filter((r) => r.id !== id);
      this.notify('Review deleted.');
    },

    async purgeDemoReviews() {
      const res = await api.post('/api/v1/admin/reviews/purge-demo');
      this.reviews = this.reviews.filter((r) => !r.is_demo);
      this.notify(res.data.message);
    },

    async fetchContactMessages(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/contact-messages', { params });
        this.contactMessages = res.data.data.data || [];
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load support messages.', 'error');
      }
    },

    async updateContactMessage(id, status) {
      const res = await api.patch(`/api/v1/admin/contact-messages/${id}`, { status });
      const idx = this.contactMessages.findIndex((m) => m.id === id);
      if (idx !== -1) this.contactMessages[idx] = res.data.data;
      this.notify('Support message updated.');
    },

    async fetchSubscribers() {
      try {
        const res = await api.get('/api/v1/admin/subscribers');
        this.subscribers = res.data.data.data || [];
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load subscribers.', 'error');
      }
    },

    async fetchAuditLogs(params = {}) {
      try {
        const res = await api.get('/api/v1/admin/audit-logs', { params });
        this.auditLogs = res.data.data.data || [];
        this.auditLogsMeta = res.data.data;
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load audit logs.', 'error');
      }
    },

    async fetchNotifications() {
      const res = await api.get('/api/v1/admin/notifications');
      this.notifications = res.data.data || [];
    },

    async markNotificationRead(id) {
      await api.post(`/api/v1/admin/notifications/${id}/read`);
      const idx = this.notifications.findIndex((n) => n.id === id);
      if (idx !== -1) this.notifications[idx].read_at = new Date().toISOString();
    },

    async markAllNotificationsRead() {
      await api.post('/api/v1/admin/notifications/read-all');
      this.notifications.forEach((n) => {
        if (!n.read_at) n.read_at = new Date().toISOString();
      });
      this.notify('All notifications marked as read.');
    },

    async clearFacilityCache() {
      const res = await api.post('/api/v1/admin/system/clear-facility-cache');
      this.notify(res.data.message);
    },

    async runIntegrityCheck() {
      const res = await api.get('/api/v1/admin/system/integrity-check');
      return res.data.data;
    },

    async fetchProfile() {
      try {
        const res = await api.get('/api/v1/admin/profile');
        this.profile = res.data.data.user;
        this.profileAuditLogs = res.data.data.recent_actions || [];
      } catch (err) {
        this.notify(err.response?.data?.message || 'Failed to load profile.', 'error');
      }
    },

    async updateProfile(payload) {
      const res = await api.put('/api/v1/admin/profile', payload);
      this.profile = res.data.data;
      this.notify('Profile updated successfully.');
      return res.data.data;
    },

    async updateProfilePassword(payload) {
      await api.put('/api/v1/admin/profile/password', payload);
      this.notify('Password updated and logged.');
    },
  },
});
