import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AdminMasterDataView from '../views/admin/AdminMasterDataView.vue'
import { useAdminStore } from '../stores/admin'

describe('AdminMasterDataView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('displays 422 validation error inline when location creation fails', async () => {
    const store = useAdminStore()
    vi.spyOn(store, 'fetchVehicleTypes').mockResolvedValue()
    vi.spyOn(store, 'fetchLocations').mockResolvedValue()
    vi.spyOn(store, 'createLocation').mockRejectedValueOnce({
      response: {
        data: {
          message: 'Validation failed.',
          errors: { name: ['This location already exists.'] },
        },
      },
    })

    const wrapper = mount(AdminMasterDataView)
    await flushPromises()

    await wrapper.find('input[placeholder="e.g. Gulshan-2"]').setValue('Gulshan-2')
    await wrapper.findAll('form')[1].trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.text()).toContain('This location already exists.')
    expect(wrapper.text()).toContain('Validation failed.')
  })
})

