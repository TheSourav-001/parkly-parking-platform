import api, {
  ensureCsrf,
  getDistricts,
  getDivisions,
  getUpazilas,
} from './api'
import {
  isOperatorPreviewMode,
  operatorPreview,
  operatorPreviewNotice,
} from './operatorPreview'

function getData(response) {
  return response.data?.data ?? response.data
}

export const operatorService = {
  isPreviewMode() {
    return isOperatorPreviewMode()
  },

  async getOverview() {
    if (isOperatorPreviewMode()) return operatorPreview.getOverview()
    const response = await api.get('/api/v1/operator/dashboard/overview')
    return getData(response)
  },

  async getFacilities(params = {}) {
    if (isOperatorPreviewMode()) return operatorPreview.getFacilities(params)
    const response = await api.get('/api/v1/operator/facilities', { params })
    return response.data
  },

  async createFacility(payload) {
    if (isOperatorPreviewMode()) throw new Error(operatorPreviewNotice)
    await ensureCsrf()
    const response = await api.post('/api/v1/operator/facilities', payload)
    return getData(response)
  },

  async updateFacility(id, payload) {
    if (isOperatorPreviewMode()) throw new Error(operatorPreviewNotice)
    await ensureCsrf()
    const response = await api.patch(`/api/v1/operator/facilities/${id}`, payload)
    return getData(response)
  },

  async getBookings(params = {}) {
    if (isOperatorPreviewMode()) return operatorPreview.getBookings(params)
    const response = await api.get('/api/v1/operator/bookings', { params })
    return response.data
  },

  async getReviews(params = {}) {
    if (isOperatorPreviewMode()) return operatorPreview.getReviews(params)
    const response = await api.get('/api/v1/operator/reviews', { params })
    return response.data
  },

  async getVehicleTypes() {
    if (isOperatorPreviewMode()) return operatorPreview.getVehicleTypes()
    const response = await api.get('/api/vehicle-types')
    return response.data?.data ?? []
  },

  async getRates(facilityId) {
    if (isOperatorPreviewMode()) return operatorPreview.getRates(facilityId)
    const response = await api.get(`/api/v1/operator/facilities/${facilityId}/rates`)
    return getData(response)
  },

  async saveRate(facilityId, payload) {
    if (isOperatorPreviewMode()) throw new Error(operatorPreviewNotice)
    await ensureCsrf()
    const response = await api.put(`/api/v1/operator/facilities/${facilityId}/rates`, payload)
    return getData(response)
  },

  async getAvailability(facilityId) {
    if (isOperatorPreviewMode()) return operatorPreview.getAvailability(facilityId)
    const response = await api.get(`/api/v1/operator/facilities/${facilityId}/availability`)
    return getData(response)
  },

  async updateAvailability(facilityId, vehicleTypeId, payload) {
    if (isOperatorPreviewMode()) throw new Error(operatorPreviewNotice)
    await ensureCsrf()
    const response = await api.put(
      `/api/v1/operator/facilities/${facilityId}/availability/${vehicleTypeId}`,
      payload,
    )
    return getData(response)
  },

  async getAvailabilityHistory(facilityId, params = {}) {
    if (isOperatorPreviewMode()) return operatorPreview.getAvailabilityHistory(facilityId, params)
    const response = await api.get(
      `/api/v1/operator/facilities/${facilityId}/availability/history`,
      { params },
    )
    return response.data
  },

  async getLocationDivisions() {
    if (isOperatorPreviewMode()) return operatorPreview.getLocationDivisions()
    return getDivisions()
  },

  async getLocationDistricts(divisionId) {
    if (isOperatorPreviewMode()) return operatorPreview.getLocationDistricts(divisionId)
    return getDistricts(divisionId)
  },

  async getLocationThanas(districtId) {
    if (isOperatorPreviewMode()) return operatorPreview.getLocationThanas(districtId)
    return getUpazilas(districtId)
  },

  async getLocationAreas(thanaId) {
    if (isOperatorPreviewMode()) return operatorPreview.getLocationAreas(thanaId)
    const response = await api.get('/api/locations/areas', { params: { thana_id: thanaId } })
    if (!Array.isArray(response.data?.data)) {
      throw new Error('The location service returned an invalid area list.')
    }
    return response.data.data
  },
}
