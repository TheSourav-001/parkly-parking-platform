import { afterEach, describe, expect, it } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import OperatorAvailabilityView from '../views/operator/OperatorAvailabilityView.vue'
import { enterOperatorPreview, exitOperatorPreview } from '../services/operatorPreview'

describe('Operator availability view', () => {
  afterEach(() => {
    exitOperatorPreview()
  })

  it('initializes vehicle forms before rendering a selected facility', async () => {
    enterOperatorPreview()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/operator/availability', component: OperatorAvailabilityView }],
    })
    await router.push('/operator/availability?facility_id=201')
    await router.isReady()

    const wrapper = mount(OperatorAvailabilityView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.findAll('.vehicle-management-card')).toHaveLength(3)
    expect(wrapper.text()).toContain('Gulshan Central Parking')
    expect(wrapper.text()).toContain('Availability history')
    wrapper.unmount()
  })
})
