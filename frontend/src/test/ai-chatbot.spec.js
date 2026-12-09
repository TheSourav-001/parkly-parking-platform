import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  sendAskParklyMessage,
  selectCostOptimalPlan,
  getKeysForProvider,
  clearKeyCooldowns,
} from '../services/parklyAiService'

describe('Ask Parkly AI Conversational Intent & Safety', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    // Simulate offline/fallback LLM so deterministic grounded rules are tested directly
    vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Network offline'))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns a natural greeting with zero facility cards for "hi"', async () => {
    const res = await sendAskParklyMessage([{ role: 'user', content: 'hi' }])
    expect(res.facilities).toEqual([])
    expect(res.reply).toBeTruthy()
  })

  it('returns real Dhaka facility cards when user asks for parking in Mirpur for an SUV', async () => {
    const res = await sendAskParklyMessage([
      { role: 'user', content: 'Parking in Mirpur 10 for an SUV for 2 hours' },
    ])
    expect(res.facilities.length).toBeGreaterThan(0)
    expect(res.facilities.some((f) => f.thana === 'mirpur')).toBe(true)
  })

  it('selects lowest-cost model first for simple/general queries and higher-capability for complex queries', () => {
    const simplePlan = selectCostOptimalPlan('kemon aso', true)
    expect(simplePlan[0]).toEqual({ provider: 'groq', model: 'openai/gpt-oss-20b' })

    const complexPlan = selectCostOptimalPlan(
      'I need covered EV charging parking near Gulshan 2 for my SUV for 5 hours with CCTV',
      false
    )
    expect(complexPlan[0]).toEqual({ provider: 'openai', model: 'gpt-4o-mini' })
    expect(complexPlan[1]).toEqual({ provider: 'groq', model: 'openai/gpt-oss-120b' })
  })

  it('parses and deduplicates single and comma-separated API keys', () => {
    const keys = getKeysForProvider('VITE_GROQ_API_KEY', 'VITE_GROQ_API_KEYS', {
      VITE_GROQ_API_KEY: 'gsk_key_1',
      VITE_GROQ_API_KEYS: 'gsk_key_1, gsk_key_2 , gsk_key_3',
    })
    expect(keys).toEqual(['gsk_key_1', 'gsk_key_2', 'gsk_key_3'])
  })

  it('automatically fails over to the next provider when primary returns 429 rate limit', async () => {
    clearKeyCooldowns()
    vi.stubEnv('VITE_GROQ_API_KEY', 'test-key')
    const fetchMock = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 429 })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: 'Hello! Failover succeeded.' } }],
        }),
      })

    const res = await sendAskParklyMessage([{ role: 'user', content: 'hi' }])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(res.reply).toBe('Hello! Failover succeeded.')
  })
})

