import { afterEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import {
  enterOperatorPreview,
  exitOperatorPreview,
  isOperatorPreviewMode,
  operatorPreviewNotice,
} from '../services/operatorPreview'
import { operatorService } from '../services/operatorService'

describe('Operator dashboard development preview', () => {
  afterEach(() => {
    exitOperatorPreview()
    vi.restoreAllMocks()
  })

  it('uses labeled sample data without calling operator APIs or saving changes', async () => {
    const getSpy = vi.spyOn(api, 'get')
    const postSpy = vi.spyOn(api, 'post')

    expect(isOperatorPreviewMode()).toBe(false)
    enterOperatorPreview()

    expect(isOperatorPreviewMode()).toBe(true)
    const facilities = await operatorService.getFacilities({ page: 2, per_page: 2 })
    const bookings = await operatorService.getBookings({ status: 'completed', per_page: 10 })

    expect(facilities.meta).toMatchObject({ current_page: 2, total: 3, last_page: 2 })
    expect(facilities.data.map(facility => facility.name)).toEqual(['Banani Business Centre'])
    expect(bookings.data).toHaveLength(3)
    expect(bookings.data.every(booking => booking.booking_status === 'completed')).toBe(true)
    await expect(operatorService.createFacility({ name: 'Not saved' })).rejects.toThrow(operatorPreviewNotice)
    expect(getSpy).not.toHaveBeenCalled()
    expect(postSpy).not.toHaveBeenCalled()
  })
})
