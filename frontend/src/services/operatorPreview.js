const PREVIEW_STORAGE_KEY = 'parkly-operator-dashboard-preview'

const previewDivisions = [
  { id: 1, parent_id: null, name: 'Dhaka', type: 'division', slug: 'dhaka' },
]

const previewDistricts = [
  { id: 2, parent_id: 1, name: 'Dhaka', type: 'district', slug: 'dhaka' },
]

const previewThanas = [
  { id: 3, parent_id: 2, name: 'Gulshan', type: 'thana', slug: 'gulshan' },
  { id: 4, parent_id: 2, name: 'Dhanmondi', type: 'thana', slug: 'dhanmondi' },
  { id: 5, parent_id: 2, name: 'Banani', type: 'thana', slug: 'banani' },
  { id: 10, parent_id: 2, name: 'Mirpur', type: 'thana', slug: 'mirpur' },
]

const previewAreas = [
  { id: 6, thana_id: 3, name: 'Gulshan 2', name_en: 'Gulshan 2', slug: 'gulshan-2' },
  { id: 7, thana_id: 3, name: 'Gulshan 1', name_en: 'Gulshan 1', slug: 'gulshan-1' },
  { id: 8, thana_id: 4, name: 'Dhanmondi 27', name_en: 'Dhanmondi 27', slug: 'dhanmondi-27' },
  { id: 9, thana_id: 5, name: 'Banani 11', name_en: 'Banani 11', slug: 'banani-11' },
  { id: 11, thana_id: 10, name: 'Mirpur 10', name_en: 'Mirpur 10', slug: 'mirpur-10' },
]

const previewVehicleTypes = [
  { id: 1, name: 'Car', slug: 'car', is_active: true },
  { id: 2, name: 'Motorcycle', slug: 'motorcycle', is_active: true },
  { id: 3, name: 'SUV', slug: 'suv', is_active: true },
  { id: 4, name: 'Microbus', slug: 'microbus', is_active: true },
]

function dateAt(offsetMinutes) {
  return new Date(Date.now() + offsetMinutes * 60_000).toISOString()
}

const previewFacilities = [
  {
    id: 201,
    name: 'Gulshan Central Parking',
    slug: 'preview-gulshan-central',
    address_text: 'Road 113, Gulshan 2, Dhaka',
    contact_number: '01700000000',
    latitude: '23.7925',
    longitude: '90.4078',
    description: 'Covered parking close to Gulshan Circle 2.',
    is_active: true,
    status: 'active',
    location_id: 6,
    division_id: 1,
    district_id: 2,
    thana_id: 3,
    area_id: 6,
    location: { id: 6, name: 'Gulshan 2', type: 'area' },
    vehicle_rates: [
      {
        id: 601,
        vehicle_type: { id: 1, name: 'Car', slug: 'car' },
        rate_amount: '80.00',
        rate_unit: 'hour',
        min_charge_amount: '40.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 602,
        vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' },
        rate_amount: '30.00',
        rate_unit: 'hour',
        min_charge_amount: '15.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 604,
        vehicle_type: { id: 3, name: 'SUV', slug: 'suv' },
        rate_amount: '100.00',
        rate_unit: 'hour',
        min_charge_amount: '50.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 605,
        vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' },
        rate_amount: '120.00',
        rate_unit: 'hour',
        min_charge_amount: '60.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
    ],
    availability: [
      { id: 701, vehicle_type: { id: 1, name: 'Car', slug: 'car' }, total_slots: 48, available_slots: 21, last_updated_at: dateAt(-12) },
      { id: 702, vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' }, total_slots: 30, available_slots: 17, last_updated_at: dateAt(-18) },
      { id: 705, vehicle_type: { id: 3, name: 'SUV', slug: 'suv' }, total_slots: 20, available_slots: 8, last_updated_at: dateAt(-22) },
      { id: 706, vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' }, total_slots: 10, available_slots: 3, last_updated_at: dateAt(-25) },
    ],
  },
  {
    id: 202,
    name: 'Dhanmondi Lake Garage',
    slug: 'preview-dhanmondi-lake',
    address_text: 'Road 27, Dhanmondi, Dhaka',
    contact_number: '01700000000',
    latitude: '23.7461',
    longitude: '90.3762',
    description: 'Secure multi-level parking near Dhanmondi Lake.',
    is_active: true,
    status: 'active',
    location_id: 8,
    division_id: 1,
    district_id: 2,
    thana_id: 4,
    area_id: 8,
    location: { id: 8, name: 'Dhanmondi 27', type: 'area' },
    vehicle_rates: [
      {
        id: 603,
        vehicle_type: { id: 1, name: 'Car', slug: 'car' },
        rate_amount: '65.00',
        rate_unit: 'hour',
        min_charge_amount: '30.00',
        currency: 'BDT',
        is_active: false,
        verification_status: 'pending_verification',
      },
      {
        id: 606,
        vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' },
        rate_amount: '25.00',
        rate_unit: 'hour',
        min_charge_amount: '10.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 607,
        vehicle_type: { id: 3, name: 'SUV', slug: 'suv' },
        rate_amount: '90.00',
        rate_unit: 'hour',
        min_charge_amount: '45.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 608,
        vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' },
        rate_amount: '110.00',
        rate_unit: 'hour',
        min_charge_amount: '55.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
    ],
    availability: [
      { id: 703, vehicle_type: { id: 1, name: 'Car', slug: 'car' }, total_slots: 36, available_slots: 9, last_updated_at: dateAt(-30) },
      { id: 704, vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' }, total_slots: 18, available_slots: 12, last_updated_at: dateAt(-45) },
      { id: 707, vehicle_type: { id: 3, name: 'SUV', slug: 'suv' }, total_slots: 16, available_slots: 5, last_updated_at: dateAt(-37) },
      { id: 708, vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' }, total_slots: 8, available_slots: 2, last_updated_at: dateAt(-42) },
    ],
  },
  {
    id: 203,
    name: 'Banani Business Centre',
    slug: 'preview-banani-centre',
    address_text: 'Road 11, Banani, Dhaka',
    contact_number: '01700000000',
    latitude: '23.7937',
    longitude: '90.4031',
    description: 'New facility awaiting platform review.',
    is_active: false,
    status: 'inactive',
    location_id: 9,
    division_id: 1,
    district_id: 2,
    thana_id: 5,
    area_id: 9,
    location: { id: 9, name: 'Banani 11', type: 'area' },
    vehicle_rates: [
      {
        id: 609,
        vehicle_type: { id: 1, name: 'Car', slug: 'car' },
        rate_amount: '70.00',
        rate_unit: 'hour',
        min_charge_amount: '35.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 610,
        vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' },
        rate_amount: '25.00',
        rate_unit: 'hour',
        min_charge_amount: '12.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 611,
        vehicle_type: { id: 3, name: 'SUV', slug: 'suv' },
        rate_amount: '85.00',
        rate_unit: 'hour',
        min_charge_amount: '40.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 612,
        vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' },
        rate_amount: '100.00',
        rate_unit: 'hour',
        min_charge_amount: '50.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
    ],
    availability: [
      { id: 709, vehicle_type: { id: 1, name: 'Car', slug: 'car' }, total_slots: 24, available_slots: 16, last_updated_at: dateAt(-34) },
      { id: 710, vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' }, total_slots: 12, available_slots: 9, last_updated_at: dateAt(-38) },
      { id: 711, vehicle_type: { id: 3, name: 'SUV', slug: 'suv' }, total_slots: 10, available_slots: 6, last_updated_at: dateAt(-41) },
      { id: 712, vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' }, total_slots: 6, available_slots: 4, last_updated_at: dateAt(-48) },
    ],
  },
  {
    id: 204,
    name: 'Mirpur Metro Parking Hub',
    slug: 'preview-mirpur-metro-hub',
    address_text: 'Section 10, Mirpur, Dhaka',
    contact_number: '01700000000',
    latitude: '23.8067',
    longitude: '90.3687',
    description: 'Convenient multi-level parking near Mirpur 10 metro station.',
    is_active: true,
    status: 'active',
    location_id: 11,
    division_id: 1,
    district_id: 2,
    thana_id: 10,
    area_id: 11,
    location: { id: 11, name: 'Mirpur 10', type: 'area' },
    vehicle_rates: [
      {
        id: 613,
        vehicle_type: { id: 1, name: 'Car', slug: 'car' },
        rate_amount: '75.00',
        rate_unit: 'hour',
        min_charge_amount: '35.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 614,
        vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' },
        rate_amount: '28.00',
        rate_unit: 'hour',
        min_charge_amount: '14.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 615,
        vehicle_type: { id: 3, name: 'SUV', slug: 'suv' },
        rate_amount: '95.00',
        rate_unit: 'hour',
        min_charge_amount: '45.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
      {
        id: 616,
        vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' },
        rate_amount: '115.00',
        rate_unit: 'hour',
        min_charge_amount: '55.00',
        currency: 'BDT',
        is_active: true,
        verification_status: 'verified',
      },
    ],
    availability: [
      { id: 713, vehicle_type: { id: 1, name: 'Car', slug: 'car' }, total_slots: 32, available_slots: 13, last_updated_at: dateAt(-20) },
      { id: 714, vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' }, total_slots: 40, available_slots: 25, last_updated_at: dateAt(-24) },
      { id: 715, vehicle_type: { id: 3, name: 'SUV', slug: 'suv' }, total_slots: 18, available_slots: 7, last_updated_at: dateAt(-29) },
      { id: 716, vehicle_type: { id: 4, name: 'Microbus', slug: 'microbus' }, total_slots: 12, available_slots: 4, last_updated_at: dateAt(-33) },
    ],
  },
]

const previewBookings = [
  {
    id: 801,
    booking_reference: 'PKY-PREVIEW-0001',
    facility: { id: 201, name: 'Gulshan Central Parking' },
    vehicle_type: { id: 1, name: 'Car', slug: 'car' },
    booking_status: 'active',
    planned_start_at: dateAt(-45),
    planned_end_at: dateAt(75),
    duration_minutes: 120,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-1234' },
  },
  {
    id: 802,
    booking_reference: 'PKY-PREVIEW-0002',
    facility: { id: 201, name: 'Gulshan Central Parking' },
    vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' },
    booking_status: 'confirmed',
    planned_start_at: dateAt(35),
    planned_end_at: dateAt(155),
    duration_minutes: 120,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-5678' },
  },
  {
    id: 803,
    booking_reference: 'PKY-PREVIEW-0003',
    facility: { id: 202, name: 'Dhanmondi Lake Garage' },
    vehicle_type: { id: 1, name: 'Car', slug: 'car' },
    booking_status: 'completed',
    planned_start_at: dateAt(-1800),
    planned_end_at: dateAt(-1560),
    duration_minutes: 240,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-9012' },
  },
  {
    id: 804,
    booking_reference: 'PKY-PREVIEW-0004',
    facility: { id: 201, name: 'Gulshan Central Parking' },
    vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' },
    booking_status: 'completed',
    planned_start_at: dateAt(-3900),
    planned_end_at: dateAt(-3660),
    duration_minutes: 240,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-3456' },
  },
  {
    id: 805,
    booking_reference: 'PKY-PREVIEW-0005',
    facility: { id: 202, name: 'Dhanmondi Lake Garage' },
    vehicle_type: { id: 1, name: 'Car', slug: 'car' },
    booking_status: 'completed',
    planned_start_at: dateAt(-5400),
    planned_end_at: dateAt(-5160),
    duration_minutes: 240,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-7890' },
  },
  {
    id: 806,
    booking_reference: 'PKY-PREVIEW-0006',
    facility: { id: 203, name: 'Banani Business Centre' },
    vehicle_type: { id: 1, name: 'Car', slug: 'car' },
    booking_status: 'pending_payment',
    planned_start_at: dateAt(300),
    planned_end_at: dateAt(420),
    duration_minutes: 120,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-2468' },
  },
  {
    id: 807,
    booking_reference: 'PKY-PREVIEW-0007',
    facility: { id: 201, name: 'Gulshan Central Parking' },
    vehicle_type: { id: 1, name: 'Car', slug: 'car' },
    booking_status: 'cancelled',
    planned_start_at: dateAt(-7800),
    planned_end_at: dateAt(-7680),
    duration_minutes: 120,
    customer: { name: 'Sample customer', phone: '01700000000', vehicle_plate_number: 'DHAKA-METRO-XX-1357' },
  },
]

const previewReviews = [
  {
    id: 1001,
    customer_name: 'Nadia Rahman',
    rating: 5,
    comment: 'Easy to find, secure and spotless. The attendant helped me park quickly before my meeting.',
    facility: { id: 201, name: 'Gulshan Central Parking' },
    status: 'published',
    reviewed_at: dateAt(-95_000),
  },
  {
    id: 1002,
    customer_name: 'Imran Chowdhury',
    rating: 5,
    comment: 'Booking and entry were both smooth. I appreciated the clear hourly rate and well-lit garage.',
    facility: { id: 202, name: 'Dhanmondi Lake Garage' },
    status: 'published',
    reviewed_at: dateAt(-265_000),
  },
  {
    id: 1003,
    customer_name: 'Farzana Islam',
    rating: 4,
    comment: 'Friendly staff and a convenient location. The exit was a little slow during the evening rush.',
    facility: { id: 201, name: 'Gulshan Central Parking' },
    status: 'published',
    reviewed_at: dateAt(-525_000),
  },
  {
    id: 1004,
    customer_name: 'Rafi Ahmed',
    rating: 3,
    comment: 'The space was safe and easy to book, though finding the entrance took me a few extra minutes.',
    facility: { id: 204, name: 'Mirpur Metro Parking Hub' },
    status: 'published',
    reviewed_at: dateAt(-1_050_000),
  },
]

const previewHistory = [
  { id: 901, facility_id: 201, vehicle_type: { id: 1, name: 'Car', slug: 'car' }, old_available_slots: 23, new_available_slots: 21, change_reason: 'Updated after evening arrivals', created_at: dateAt(-12) },
  { id: 902, facility_id: 201, vehicle_type: { id: 2, name: 'Motorcycle', slug: 'motorcycle' }, old_available_slots: 18, new_available_slots: 17, change_reason: 'Manual count', created_at: dateAt(-18) },
  { id: 903, facility_id: 202, vehicle_type: { id: 1, name: 'Car', slug: 'car' }, old_available_slots: 10, new_available_slots: 9, change_reason: 'One space reserved', created_at: dateAt(-30) },
]

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function paginate(items, params = {}) {
  const page = Math.max(1, Number(params.page) || 1)
  const perPage = Math.min(100, Math.max(1, Number(params.per_page) || 15))
  const lastPage = Math.max(1, Math.ceil(items.length / perPage))
  const start = (page - 1) * perPage

  return {
    data: clone(items.slice(start, start + perPage)),
    meta: {
      current_page: page,
      per_page: perPage,
      total: items.length,
      last_page: lastPage,
    },
  }
}

function reviewSummary(reviews) {
  const count = reviews.length
  const average = count ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / count) * 10) / 10 : null
  return {
    average,
    total_published: count,
    distribution: [5, 4, 3, 2, 1].map(star => {
      const starCount = reviews.filter(review => review.rating === star).length
      return {
        star,
        count: starCount,
        percent: count ? Math.round((starCount / count) * 100) : 0,
      }
    }),
  }
}

export function isOperatorPreviewMode() {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false

  try {
    return window.sessionStorage.getItem(PREVIEW_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function enterOperatorPreview() {
  if (!import.meta.env.DEV || typeof window === 'undefined') return

  try {
    window.sessionStorage.setItem(PREVIEW_STORAGE_KEY, '1')
  } catch {
    return
  }
}

export function exitOperatorPreview() {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.removeItem(PREVIEW_STORAGE_KEY)
  } catch {
    return
  }
}

export const operatorPreview = {
  getOverview() {
    const now = Date.now()
    return clone({
      facilities: {
        total: previewFacilities.length,
        active: previewFacilities.filter(facility => facility.is_active).length,
        inactive: previewFacilities.filter(facility => !facility.is_active).length,
      },
      bookings: {
        total: previewBookings.length,
        current: previewBookings.filter(booking =>
          ['confirmed', 'active'].includes(booking.booking_status)
          && Date.parse(booking.planned_start_at) <= now
          && Date.parse(booking.planned_end_at) >= now
        ).length,
        completed: previewBookings.filter(booking => booking.booking_status === 'completed').length,
      },
      verified_payments: [{ currency: 'BDT', amount: '12450.00' }],
    })
  },

  getFacilities(params) {
    return paginate(previewFacilities, params)
  },

  getBookings(params = {}) {
    let rows = [...previewBookings]
    if (params.facility_id) {
      rows = rows.filter(booking => String(booking.facility.id) === String(params.facility_id))
    }
    if (params.status) {
      rows = rows.filter(booking => booking.booking_status === params.status)
    }
    if (params.from) {
      rows = rows.filter(booking => booking.planned_start_at.slice(0, 10) >= params.from)
    }
    if (params.to) {
      rows = rows.filter(booking => booking.planned_start_at.slice(0, 10) <= params.to)
    }
    rows.sort((a, b) => Date.parse(b.planned_start_at) - Date.parse(a.planned_start_at))
    return paginate(rows, params)
  },

  getReviews(params = {}) {
    const facilityId = params.facility_id
    const summaryReviews = previewReviews.filter(review =>
      !facilityId || String(review.facility.id) === String(facilityId)
    )
    let rows = [...summaryReviews]

    if (params.rating) {
      rows = rows.filter(review => String(review.rating) === String(params.rating))
    }

    rows.sort((a, b) => {
      const comparison = Date.parse(a.reviewed_at) - Date.parse(b.reviewed_at)
      return params.sort === 'oldest' ? comparison : -comparison
    })

    return {
      ...paginate(rows, params),
      status: 'success',
      summary: reviewSummary(summaryReviews),
    }
  },

  getVehicleTypes() {
    return clone(previewVehicleTypes)
  },

  getRates(facilityId) {
    const facility = previewFacilities.find(item => String(item.id) === String(facilityId))
    return clone(facility?.vehicle_rates || [])
  },

  getAvailability(facilityId) {
    const facility = previewFacilities.find(item => String(item.id) === String(facilityId))
    return clone(facility?.availability || [])
  },

  getAvailabilityHistory(facilityId, params = {}) {
    const rows = previewHistory.filter(item => String(item.facility_id) === String(facilityId))
    return paginate(rows, params)
  },

  getLocationDivisions() {
    return clone(previewDivisions)
  },

  getLocationDistricts(divisionId) {
    return clone(previewDistricts.filter(item => String(item.parent_id) === String(divisionId)))
  },

  getLocationThanas(districtId) {
    return clone(previewThanas.filter(item => String(item.parent_id) === String(districtId)))
  },

  getLocationAreas(thanaId) {
    return clone(previewAreas.filter(item => String(item.thana_id) === String(thanaId)))
  },
}

export const operatorPreviewNotice = 'Development preview only. Sample data is not connected to the backend; changes are disabled and will not be saved.'
