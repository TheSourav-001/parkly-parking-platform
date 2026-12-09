import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import OperatorSettlementsView from '../views/operator/OperatorSettlementsView.vue'
import api from '../services/api'

describe('OperatorSettlementsView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('fetches and renders backend settlement totals', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: { period: 'all', count: 3, gross: 500, commission_rate: 0.1, commission: 50, net_payable: 450 },
      },
    })

    const wrapper = mount(OperatorSettlementsView)
    await flushPromises()

    expect(wrapper.text()).toContain('৳500')
    expect(wrapper.text()).toContain('৳50')
    expect(wrapper.text()).toContain('৳450')
    expect(wrapper.text()).toContain('3 paid bookings')
  })
})

