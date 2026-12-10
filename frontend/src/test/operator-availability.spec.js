import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import api from '../services/api'
import OperatorAvailabilityView from '../views/operator/OperatorAvailabilityView.vue'
import { enterOperatorPreview, exitOperatorPreview } from '../services/operatorPreview'

describe('Operator availability view', () => {
  afterEach(() => {
    exitOperatorPreview()
    vi.restoreAllMocks()
  })

  it('initializes vehicle forms before rendering a selected facility', async () => {
    enterOperatorPreview()
    const writeRequests = ['post', 'put', 'patch', 'delete'].map(method => vi.spyOn(api, method))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/operator/availability', component: OperatorAvailabilityView }],
    })
    await router.push('/operator/availability?facility_id=201')
    await router.isReady()

    const wrapper = mount(OperatorAvailabilityView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.findAll('.vehicle-management-card')).toHaveLength(4)
    expect(wrapper.text()).toContain('Gulshan Central Parking')
    expect(wrapper.text()).toContain('PREVIEW DATA')
    expect(wrapper.text()).toContain('Microbus')
    expect(wrapper.get('#rate-amount-4').element.value).toBe('120.00')
    expect(wrapper.get('#min-charge-4').element.value).toBe('60.00')
    expect(wrapper.get('#total-slots-4').element.value).toBe('10')
    expect(wrapper.get('#available-slots-4').element.value).toBe('3')
    expect(wrapper.findAll('button').filter(button => button.text() === 'Save rate').every(button => button.attributes('disabled') !== undefined)).toBe(true)
    expect(wrapper.findAll('button').filter(button => button.text() === 'Update availability').every(button => button.attributes('disabled') !== undefined)).toBe(true)
    expect(wrapper.text()).toContain('Availability history')
    expect(writeRequests.every(request => request.mock.calls.length === 0)).toBe(true)
    wrapper.unmount()
  })
})
