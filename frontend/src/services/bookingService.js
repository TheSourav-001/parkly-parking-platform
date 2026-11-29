import api, { ensureCsrf } from './api'

export const bookingService = {
  /**
   * Calculate booking rate and check availability
   */
  async calculateQuote(payload) {
    const response = await api.post('/api/v1/bookings/calculate', payload)
    return response.data
  },

  /**
   * Create new booking
   */
  async createBooking(payload) {
    await ensureCsrf()
    const response = await api.post('/api/v1/bookings', payload)
    return response.data
  },

  /**
   * Get booking details
   */
  async getBooking(id) {
    const response = await api.get(`/api/v1/bookings/${id}`)
    return response.data
  },

  /**
   * Get digital pass
   */
  async getDigitalPass(id) {
    const response = await api.get(`/api/v1/bookings/${id}/pass`)
    return response.data
  },
}

export const paymentService = {
  /**
   * Initiate payment transaction
   */
  async initiatePayment(payload) {
    await ensureCsrf()
    const response = await api.post('/api/v1/payments/initiate', payload)
    return response.data
  },

  /**
   * Verify payment (e.g. Sandbox verification or gateway callback)
   */
  async verifyPayment(payload) {
    await ensureCsrf()
    const response = await api.post('/api/v1/payments/verify', payload)
    return response.data
  },
}
