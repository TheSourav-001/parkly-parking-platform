import api from './api'

/**
 * Fetch full parking facility details by ID with optional AbortSignal.
 */
export async function fetchParkingFacilityById(id, signal) {
  const response = await api.get(`/api/v1/parking-facilities/${id}`, { signal })
  return response.data?.data || response.data
}

/**
 * Build proxy URL for a facility photo served through the Laravel backend.
 */
export function buildFacilityPhotoUrl(facilityId, photoId, width = 1200) {
  const base = api.defaults.baseURL || ''
  return `${base}/api/v1/parking-facilities/${facilityId}/photos/${photoId}?w=${width}`
}

