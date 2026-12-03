import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../services/api'

export const useReviewsStore = defineStore('reviews', () => {
  const summary = ref(null)
  const items = ref([])
  const loading = ref(false)
  const error = ref('')

  async function fetchSummary(facilityId) {
    try {
      const res = await api.get(`/api/v1/parking-facilities/${facilityId}/reviews/summary`)
      summary.value = res.data?.data || null
      return summary.value
    } catch {
      summary.value = null
      return null
    }
  }

  async function fetchReviews(facilityId, { sort = 'newest', rating = null, page = 1 } = {}) {
    loading.value = true
    error.value = ''
    try {
      const params = { sort, page }
      if (rating) params.rating = rating
      const res = await api.get(`/api/v1/parking-facilities/${facilityId}/reviews`, { params })
      const data = res.data?.data || []
      items.value = page === 1 ? data : [...items.value, ...data]
      return res.data
    } catch {
      error.value = 'Unable to load reviews.'
      return null
    } finally {
      loading.value = false
    }
  }

  async function submitReview(facilityId, payload) {
    const res = await api.post(`/api/v1/parking-facilities/${facilityId}/reviews`, payload)
    await Promise.all([fetchSummary(facilityId), fetchReviews(facilityId)])
    return res.data?.data
  }

  return {
    summary,
    items,
    loading,
    error,
    fetchSummary,
    fetchReviews,
    submitReview,
  }
})

