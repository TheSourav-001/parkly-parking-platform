import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import api from '../services/api'
import OperatorFacilitiesView from '../views/operator/OperatorFacilitiesView.vue'
import { enterOperatorPreview, exitOperatorPreview } from '../services/operatorPreview'

describe('Operator facilities view', () => {
  afterEach(() => {
    exitOperatorPreview()
    vi.restoreAllMocks()
  })

  it('displays four labeled preview facilities in the existing facility grid', async () => {
    enterOperatorPreview()
    const writeRequests = ['post', 'put', 'patch', 'delete'].map(method => vi.spyOn(api, method))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/operator/facilities', component: OperatorFacilitiesView },
        { path: '/operator/availability', component: { template: '<div />' } },
      ],
    })
    await router.push('/operator/facilities')
    await router.isReady()

    const wrapper = mount(OperatorFacilitiesView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.findAll('.facility-card')).toHaveLength(4)
    expect(wrapper.get('.preview-data-banner').text()).toContain('PREVIEW DATA')
    expect(wrapper.findAll('.facility-card').map(card => card.find('h3').text())).toEqual([
      'Gulshan Central Parking',
      'Dhanmondi Lake Garage',
      'Banani Business Centre',
      'Mirpur Metro Parking Hub',
    ])
    expect(wrapper.findAll('.facility-summary-grid > div:nth-child(2) strong').map(item => item.text()))
      .toEqual(['4', '4', '4', '4'])

    await wrapper.get('.page-heading-row button').trigger('click')
    await flushPromises()
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(writeRequests.every(request => request.mock.calls.length === 0)).toBe(true)
    wrapper.unmount()
  })
})
