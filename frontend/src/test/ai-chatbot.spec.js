import { describe, it, expect, vi, beforeEach } from 'vitest'
import { sendAskParklyMessage } from '../services/parklyAiService'

describe('Ask Parkly AI Conversational Intent & Safety', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    // Simulate offline/fallback LLM so deterministic grounded rules are tested directly
    vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Network offline'))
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
})

