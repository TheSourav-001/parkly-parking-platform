import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import OperatorOccupancyView from '../views/operator/OperatorOccupancyView.vue'
import { enterOperatorPreview, exitOperatorPreview } from '../services/operatorPreview'
import { operatorService } from '../services/operatorService'
import api from '../services/api'

const facilities = [{ id: 41, name: 'Central Parking', is_active: true }]

function availabilityRow(id, name, slug, total, available) {
  return {
    id,
    vehicle_type: { id, name, slug },
    total_slots: total,
    available_slots: available,
    last_updated_at: '2025-06-10T09:30:00Z',
  }
}

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/operator/occupancy', component: OperatorOccupancyView },
      { path: '/operator/facilities', component: { template: '<div />' } },
      { path: '/operator/availability', component: { template: '<div />' } },
    ],
  })
  await router.push('/operator/occupancy')
  await router.isReady()
  const wrapper = mount(OperatorOccupancyView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

describe('Operator occupancy view', () => {
  afterEach(() => {
    exitOperatorPreview()
    vi.restoreAllMocks()
  })

  it('aggregates reported availability and refreshes the selected facility', async () => {
    vi.spyOn(operatorService, 'isPreviewMode').mockReturnValue(false)
    vi.spyOn(operatorService, 'getFacilities').mockResolvedValue({ data: facilities })
    const getAvailability = vi.spyOn(operatorService, 'getAvailability')
      .mockResolvedValueOnce([
        availabilityRow(1, 'Car', 'car', 20, 8),
        availabilityRow(2, 'Motorcycle', 'motorcycle', 10, 4),
      ])
      .mockResolvedValueOnce([
        availabilityRow(1, 'Car', 'car', 20, 4),
        availabilityRow(2, 'Motorcycle', 'motorcycle', 10, 4),
      ])

    const wrapper = await mountView()

    expect(wrapper.findAll('.summary-value').map(element => element.text())).toEqual(['30', '12', 'Not reported', '18'])
    expect(wrapper.text()).toContain('Last updated')
    expect(wrapper.text()).toContain('Car')
    expect(wrapper.text()).toContain('Motorcycle')

    await wrapper.get('button[aria-label="Refresh availability data"]').trigger('click')
    await flushPromises()

    expect(getAvailability).toHaveBeenNthCalledWith(2, '41')
    expect(wrapper.findAll('.summary-value').map(element => element.text())).toEqual(['30', '8', 'Not reported', '22'])
    wrapper.unmount()
  })

  it('shows an empty state instead of fabricated zero totals when no records exist', async () => {
    vi.spyOn(operatorService, 'isPreviewMode').mockReturnValue(false)
    vi.spyOn(operatorService, 'getFacilities').mockResolvedValue({ data: facilities })
    vi.spyOn(operatorService, 'getAvailability').mockResolvedValue([])

    const wrapper = await mountView()

    expect(wrapper.text()).toContain('No availability reported')
    expect(wrapper.findAll('.summary-value')).toHaveLength(0)
    wrapper.unmount()
  })

  it('shows clearly labeled illustrative occupancy without sending API or write requests', async () => {
    enterOperatorPreview()
    const getFacilities = vi.spyOn(operatorService, 'getFacilities')
    const getAvailability = vi.spyOn(operatorService, 'getAvailability')
    const writeRequests = ['post', 'put', 'patch', 'delete'].map(method => vi.spyOn(api, method))

    const wrapper = await mountView()

    expect(wrapper.text()).toContain('PREVIEW DATA')
    expect(wrapper.text()).toContain('Illustrative sample figures for demonstration only')
    expect(wrapper.text()).toContain('Network occupancy overview')
    expect(wrapper.text()).toContain('54.3%')
    expect(wrapper.findAll('.summary-value').map(element => element.text())).toEqual(['521', '196', '283', '42'])
    expect(wrapper.findAll('.vehicle-occupancy-row')).toHaveLength(5)
    expect(wrapper.findAll('.facility-summary-row')).toHaveLength(3)
    for (const vehicle of ['Motorcycle', 'Car', 'SUV', 'Microbus', 'Truck']) {
      expect(wrapper.text()).toContain(vehicle)
    }
    for (const facility of ['Gulshan Central Parking', 'Dhanmondi Lake Garage', 'Banani Business Centre']) {
      expect(wrapper.text()).toContain(facility)
    }
    expect(getFacilities).not.toHaveBeenCalled()
    expect(getAvailability).not.toHaveBeenCalled()
    expect(writeRequests.every(request => request.mock.calls.length === 0)).toBe(true)

    await wrapper.get('button[aria-label="Refresh preview sample"]').trigger('click')
    expect(getFacilities).not.toHaveBeenCalled()
    expect(getAvailability).not.toHaveBeenCalled()
    expect(writeRequests.every(request => request.mock.calls.length === 0)).toBe(true)
    wrapper.unmount()
  })

  it('uses only reported production data and does not invent an occupied count', async () => {
    vi.spyOn(operatorService, 'isPreviewMode').mockReturnValue(false)
    vi.spyOn(operatorService, 'getFacilities').mockResolvedValue({ data: facilities })
    vi.spyOn(operatorService, 'getAvailability').mockResolvedValue([
      availabilityRow(1, 'Car', 'car', 20, 8),
    ])

    const wrapper = await mountView()

    expect(wrapper.findAll('.summary-value').map(element => element.text())).toEqual(['20', '8', 'Not reported', '12'])
    expect(wrapper.text()).toContain('Occupancy not reported')
    expect(wrapper.text()).not.toContain('PREVIEW DATA')
    expect(wrapper.text()).not.toContain('Microbus')
    expect(wrapper.text()).not.toContain('Truck')
    wrapper.unmount()
  })
})
