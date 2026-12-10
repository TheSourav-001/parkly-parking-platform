import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import api, { resetCsrf } from '../services/api'
import OperatorSettingsView from '../views/operator/OperatorSettingsView.vue'
import { exitOperatorPreview, enterOperatorPreview } from '../services/operatorPreview'
import { useAuthStore } from '../stores/auth'

const authenticatedUser = {
  id: 17,
  name: 'Existing Operator',
  email: 'existing.operator@example.test',
  phone: '+880 1712-345678',
  role: 'operator',
  is_active: true,
  email_verified_at: '2025-11-01T10:00:00Z',
  phone_verified_at: null,
  created_at: '2025-07-01T10:00:00Z',
}

async function mountSettings() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/operator/settings', component: OperatorSettingsView },
      { path: '/operator/facilities', component: { template: '<div />' } },
    ],
  })
  await router.push('/operator/settings')
  await router.isReady()
  return mount(OperatorSettingsView, { global: { plugins: [router] } })
}

describe('Operator settings view', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    resetCsrf()
  })

  afterEach(() => {
    exitOperatorPreview()
    resetCsrf()
    vi.restoreAllMocks()
  })

  it('loads the authenticated profile and updates it through the auth store API', async () => {
    const updatedUser = { ...authenticatedUser, name: 'Updated Operator' }
    const getRequest = vi.spyOn(api, 'get').mockImplementation(async path => {
      if (path === '/api/v1/auth/me') {
        return { data: { data: { user: authenticatedUser } } }
      }
      return { data: {} }
    })
    const putRequest = vi.spyOn(api, 'put').mockResolvedValue({
      data: { message: 'Profile updated successfully.', data: { user: updatedUser } },
    })

    const wrapper = await mountSettings()
    await flushPromises()

    expect(getRequest).toHaveBeenCalledWith('/api/v1/auth/me')
    expect(wrapper.get('#operator-profile-name').element.value).toBe('Existing Operator')
    expect(wrapper.get('#operator-profile-email').element.value).toBe('existing.operator@example.test')

    await wrapper.get('#operator-profile-name').setValue('Updated Operator')
    await wrapper.get('#account-profile form').trigger('submit')
    await flushPromises()

    expect(putRequest).toHaveBeenCalledWith('/api/v1/auth/profile', {
      name: 'Updated Operator',
      email: 'existing.operator@example.test',
      phone: '+880 1712-345678',
    })
    expect(wrapper.text()).toContain('Profile updated successfully.')
    expect(useAuthStore().user.name).toBe('Updated Operator')
    wrapper.unmount()
  })

  it('validates password inputs before calling the existing password API', async () => {
    vi.spyOn(api, 'get').mockImplementation(async path => {
      if (path === '/api/v1/auth/me') {
        return { data: { data: { user: authenticatedUser } } }
      }
      return { data: {} }
    })
    const putRequest = vi.spyOn(api, 'put').mockResolvedValue({
      data: { message: 'Password updated successfully.' },
    })

    const wrapper = await mountSettings()
    await flushPromises()

    await wrapper.get('#account-security form').trigger('submit')
    expect(wrapper.text()).toContain('Current password is required.')
    expect(wrapper.text()).toContain('New password is required.')
    expect(putRequest).not.toHaveBeenCalled()

    await wrapper.get('#operator-current-password').setValue('CurrentPass123!')
    await wrapper.get('#operator-new-password').setValue('short')
    await wrapper.get('#operator-confirm-password').setValue('different')
    await wrapper.get('#account-security form').trigger('submit')
    expect(wrapper.text()).toContain('New password must be at least 8 characters.')
    expect(wrapper.text()).toContain('Passwords do not match.')
    expect(putRequest).not.toHaveBeenCalled()

    await wrapper.get('#operator-new-password').setValue('NewPassword123!')
    await wrapper.get('#operator-confirm-password').setValue('NewPassword123!')
    await wrapper.get('#account-security form').trigger('submit')
    await flushPromises()

    expect(putRequest).toHaveBeenCalledWith('/api/v1/auth/password', {
      current_password: 'CurrentPass123!',
      password: 'NewPassword123!',
      password_confirmation: 'NewPassword123!',
    })
    expect(wrapper.text()).toContain('Password updated successfully.')
    wrapper.unmount()
  })

  it('shows illustrative settings in preview and prevents backend requests', async () => {
    enterOperatorPreview()
    const requests = ['get', 'post', 'put', 'patch', 'delete'].map(method => vi.spyOn(api, method))

    const wrapper = await mountSettings()
    await flushPromises()

    expect(wrapper.get('.settings-preview-notice').text()).toContain('PREVIEW DATA')
    expect(wrapper.get('#operator-profile-name').element.value).toBe('Sample Operator')
    expect(wrapper.get('#operator-profile-email').element.value).toBe('operator@example.test')
    expect(wrapper.get('#account-information').text()).toContain('Illustrative only')
    expect(wrapper.findAll('.settings-form input').every(input => input.attributes('disabled') !== undefined)).toBe(true)
    expect(wrapper.get('[aria-label="Theme preference"]').attributes('disabled')).toBeDefined()

    await wrapper.get('#account-profile form').trigger('submit')
    await wrapper.get('#account-security form').trigger('submit')
    await flushPromises()
    expect(requests.every(request => request.mock.calls.length === 0)).toBe(true)
    wrapper.unmount()
  })
})
