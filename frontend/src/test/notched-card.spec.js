import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import NotchedCard from '../components/ui/NotchedCard.vue'

describe('NotchedCard Component', () => {
  it('renders title, description, slots, and router-link target', () => {
    const wrapper = mount(NotchedCard, {
      props: {
        to: '/privacy',
        title: 'Zero Card Storage',
        description: 'Parkly never stores card numbers.',
      },
      slots: {
        badge: '<span class="test-badge">SSLCOMMERZ</span>',
        meta: '<span class="test-meta">Tokenized</span>',
        cover: '<div class="test-cover">Visual</div>',
      },
      global: {
        stubs: {
          'router-link': {
            props: ['to'],
            template: '<a :href="to"><slot /></a>',
          },
        },
      },
    })

    expect(wrapper.find('a').attributes('href')).toBe('/privacy')
    expect(wrapper.text()).toContain('Zero Card Storage')
    expect(wrapper.text()).toContain('Parkly never stores card numbers.')
    expect(wrapper.find('.test-badge').exists()).toBe(true)
    expect(wrapper.find('.test-meta').exists()).toBe(true)
    expect(wrapper.find('.test-cover').exists()).toBe(true)
    expect(wrapper.find('.notch-disc').exists()).toBe(true)
  })

  it('mounts and unmounts twice without throwing', () => {
    for (let i = 0; i < 2; i++) {
      const wrapper = mount(NotchedCard, {
        props: {
          to: '/location-and-data-use',
          title: 'On-Click Location Only',
          description: 'Location is requested only on click.',
        },
        global: {
          stubs: {
            'router-link': { template: '<a><slot /></a>' },
          },
        },
      })
      expect(() => wrapper.unmount()).not.toThrow()
    }
  })
})

