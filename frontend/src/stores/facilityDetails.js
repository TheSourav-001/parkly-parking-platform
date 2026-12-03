import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchParkingFacilityById } from '../services/facilityService'

const CACHE_TTL_MS = 30 * 1000

export const useFacilityDetailsStore = defineStore('facilityDetails', () => {
  const cache = new Map()
  const current = ref(null)
  const loading = ref(false)
  const error = ref('')
  let activeController = null

  async function loadFacility(id, initialData = null) {
    const key = String(id)
    error.value = ''

    if (activeController) {
      activeController.abort()
      activeController = null
    }

    const cached = cache.get(key)
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      current.value = cached.data
      loading.value = false
      return cached.data
    }

    if (initialData) {
      current.value = initialData
      loading.value = false
    } else {
      loading.value = true
    }

    activeController = new AbortController()
    try {
      const data = await fetchParkingFacilityById(key, activeController.signal)
      if (data) {
        current.value = data
        cache.set(key, { data, ts: Date.now() })
      }
      return data
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError') {
        return current.value
      }
      if (!current.value) {
        error.value = 'Unable to load parking details. Please try again.'
      }
      return current.value
    } finally {
      loading.value = false
      activeController = null
    }
  }

  function abortPending() {
    if (activeController) {
      activeController.abort()
      activeController = null
    }
  }

  return {
    current,
    loading,
    error,
    loadFacility,
    abortPending,
  }
})

