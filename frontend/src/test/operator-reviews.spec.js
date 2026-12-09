import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import api from '../services/api'
import OperatorReviewsView from '../views/operator/OperatorReviewsView.vue'
import { enterOperatorPreview, exitOperatorPreview } from '../services/operatorPreview'

async function mountReviews() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/operator/reviews', component: OperatorReviewsView }],
  })
  await router.push('/operator/reviews')
  await router.isReady()
  return mount(OperatorReviewsView, { global: { plugins: [router] } })
}

describe('Operator reviews view', () => {
  beforeEach(() => {
    exitOperatorPreview()
  })

  afterEach(() => {
    exitOperatorPreview()
    vi.restoreAllMocks()
  })

  it('shows four clearly labeled illustrative reviews and never contacts the backend in preview', async () => {
    enterOperatorPreview()
    const requests = ['get', 'post', 'put', 'patch', 'delete'].map(method => vi.spyOn(api, method))

    const wrapper = await mountReviews()
    await flushPromises()

    expect(wrapper.text()).toContain('PREVIEW DATA')
    expect(wrapper.text()).toContain('4 published reviews')
    expect(wrapper.text()).toContain('4.3')
    expect(wrapper.findAll('.review-card')).toHaveLength(4)
    expect(wrapper.text()).toContain('Nadia Rahman')
    expect(wrapper.text()).toContain('The attendant helped me park quickly')

    await wrapper.get('select[aria-label="Star rating"]')
      .setValue('5')
    await wrapper.get('.review-filter-controls button').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.review-card')).toHaveLength(2)
    expect(requests.every(request => request.mock.calls.length === 0)).toBe(true)
    wrapper.unmount()
  })

  it('sends facility and rating filters to the operator reviews API', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (path) => {
      if (path === '/api/v1/operator/facilities') {
        return { data: { data: [{ id: 41, name: 'Owned Garage' }] } }
      }
      return {
        data: {
          status: 'success',
          data: [{
            id: 1,
            customer_name: 'Sam Customer',
            rating: 4,
            comment: 'A helpful and comfortable parking experience.',
            facility: { id: 41, name: 'Owned Garage' },
            status: 'published',
            reviewed_at: '2026-12-01T10:00:00.000Z',
          }],
          meta: { current_page: 1, per_page: 10, total: 1, last_page: 1 },
          summary: { average: 4, total_published: 1, distribution: [] },
        },
      }
    })
    const getRequest = vi.mocked(api.get)

    const wrapper = await mountReviews()
    await flushPromises()
    await wrapper.get('select[aria-label="Facility"]').setValue('41')
    await wrapper.get('select[aria-label="Star rating"]').setValue('4')
    await wrapper.get('.review-filter-controls button').trigger('click')
    await flushPromises()

    expect(getRequest).toHaveBeenCalledWith('/api/v1/operator/reviews', {
      params: { page: 1, per_page: 10, sort: 'newest', facility_id: '41', rating: '4' },
    })
    expect(wrapper.text()).toContain('Sam Customer')
    wrapper.unmount()
  })
})
