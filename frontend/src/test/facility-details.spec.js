import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useFacilityDetailsStore } from '../stores/facilityDetails'
import { buildFacilityPhotoUrl } from '../services/facilityService'
import api from '../services/api'

describe('Facility Details Store & Service', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('builds server-side proxy photo URLs without exposing API keys', () => {
    const url = buildFacilityPhotoUrl(27, 5, 1200)
    expect(url).toContain('/api/v1/parking-facilities/27/photos/5?w=1200')
    expect(url).not.toContain('key=')
  })

  it('loads facility details and caches subsequent requests', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: { data: { id: 27, name: 'Sadarghat Parking' } },
    })

    const store = useFacilityDetailsStore()
    const first = await store.loadFacility(27)
    expect(first.name).toBe('Sadarghat Parking')
    expect(getSpy).toHaveBeenCalledTimes(1)

    const second = await store.loadFacility(27)
    expect(second.name).toBe('Sadarghat Parking')
    expect(getSpy).toHaveBeenCalledTimes(1)
  })

  it('sets error state when API fails without initial data', async () => {
    vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network error'))
    const store = useFacilityDetailsStore()
    await store.loadFacility(999)
    expect(store.error).toBeTruthy()
    expect(store.loading).toBe(false)
  })
})

