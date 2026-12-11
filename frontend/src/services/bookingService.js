import api, { ensureCsrf } from './api'

export const bookingService = {
  async calculateQuote(payload) {
    const response = await api.post('/api/v1/bookings/calculate', payload)
    return response.data
  },

  async createBooking(payload) {
    await ensureCsrf()
    const response = await api.post('/api/v1/bookings', payload)
    return response.data
  },

  async getBooking(id, refCode = '') {
    const params = refCode ? { ref: refCode } : {}
    const response = await api.get(`/api/v1/bookings/${id}`, { params })
    return response.data
  },

  async getDigitalPass(id, refCode = '') {
    const params = refCode ? { ref: refCode } : {}
    const response = await api.get(`/api/v1/bookings/${id}/pass`, { params })
    return response.data
  },
}

export const paymentService = {
  async initiatePayment(payload) {
    await ensureCsrf()
    const response = await api.post('/api/v1/payments/initiate', payload)
    return response.data
  },

  async verifyPayment(payload) {
    await ensureCsrf()
    const response = await api.post('/api/v1/payments/verify', payload)
    return response.data
  },
}
