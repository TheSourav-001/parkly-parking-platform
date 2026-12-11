<script setup>
import { onMounted, reactive, ref } from 'vue'
import AppButton from '../../components/common/AppButton.vue'
import AppInput from '../../components/common/AppInput.vue'
import Icon from '../../components/icons/Icon.vue'
import { operatorService } from '../../services/operatorService'

const bookings = ref([])
const facilities = ref([])
const meta = ref({ current_page: 1, per_page: 15, total: 0, last_page: 1 })
const isLoading = ref(true)
const errorMessage = ref('')
const facilitiesError = ref('')
const search = ref('')
const filters = reactive({
  status: '',
  facility_id: '',
  from: '',
  to: '',
})

const statusOptions = [
  { value: 'pending_payment', label: 'Pending payment' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const visibleBookings = () => {
  const term = search.value.trim().toLowerCase()
  if (!term) return bookings.value
  return bookings.value.filter((booking) => [
    booking.booking_reference,
    booking.customer?.name,
    booking.customer?.phone,
    booking.facility?.name,
    booking.vehicle_type?.name,
  ].some(value => String(value || '').toLowerCase().includes(term)))
}

function errorText(error, fallback) {
  return error.response?.data?.message || fallback
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatDuration(minutes) {
  const duration = Number(minutes)
  if (!Number.isFinite(duration) || duration <= 0) return '—'
  const hours = Math.floor(duration / 60)
  const remainingMinutes = duration % 60
  if (!hours) return `${remainingMinutes} min`
  return remainingMinutes ? `${hours} hr ${remainingMinutes} min` : `${hours} hr`
}

async function loadFacilities() {
  facilitiesError.value = ''
  try {
    const response = await operatorService.getFacilities({ per_page: 100 })
    facilities.value = response.data || []
  } catch (error) {
    facilitiesError.value = errorText(error, 'Could not load your facilities for filtering.')
  }
}

async function loadBookings(page = 1) {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const params = {
      page,
      per_page: 15,
    }
    if (filters.status) params.status = filters.status
    if (filters.facility_id) params.facility_id = filters.facility_id
    if (filters.from) params.from = filters.from
    if (filters.to) params.to = filters.to

    const response = await operatorService.getBookings(params)
    bookings.value = response.data || []
    meta.value = response.meta || { current_page: 1, per_page: 15, total: 0, last_page: 1 }
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load bookings for your facilities.')
  } finally {
    isLoading.value = false
  }
}

function applyFilters() {
  loadBookings(1)
}

function clearFilters() {
  filters.status = ''
  filters.facility_id = ''
  filters.from = ''
  filters.to = ''
  search.value = ''
  loadBookings(1)
}

onMounted(() => {
  loadFacilities()
  loadBookings()
})
</script>

<template>
  <section class="operator-bookings">
    <div class="page-heading">
      <div>
        <p class="eyebrow">RESERVATION ACTIVITY</p>
        <h2>Bookings</h2>
        <p class="muted-copy">Reservations made at facilities you operate.</p>
      </div>
      <div class="booking-total">
        <strong>{{ meta.total.toLocaleString() }}</strong>
        <span>total bookings</span>
      </div>
    </div>

    <section class="filter-panel">
      <div class="filter-panel-heading">
        <div>
          <strong>Filter bookings</strong>
          <span>Refine by status, facility, or booking date.</span>
        </div>
        <button type="button" class="clear-filters" @click="clearFilters">Clear filters</button>
      </div>
      <div class="filter-controls">
        <label class="select-field">
          <span>Status</span>
          <select v-model="filters.status">
            <option value="">All statuses</option>
            <option v-for="status in statusOptions" :key="status.value" :value="status.value">{{ status.label }}</option>
          </select>
        </label>
        <label class="select-field">
          <span>Facility</span>
          <select v-model="filters.facility_id">
            <option value="">All facilities</option>
            <option v-for="facility in facilities" :key="facility.id" :value="facility.id">{{ facility.name }}</option>
          </select>
        </label>
        <AppInput id="booking-from" v-model="filters.from" type="date" label="From date" />
        <AppInput id="booking-to" v-model="filters.to" type="date" label="To date" />
        <AppButton variant="primary" size="md" @click="applyFilters">
          <Icon name="search" />
          Apply
        </AppButton>
      </div>
    </section>
    <div v-if="facilitiesError" class="bookings-error" role="alert">
      <span>{{ facilitiesError }}</span>
      <button type="button" @click="loadFacilities">Retry facility list</button>
    </div>

    <div class="bookings-toolbar">
      <div>
        <h3>Reservation list</h3>
        <p>Showing {{ bookings.length }} of {{ meta.total }} records on this page.</p>
      </div>
      <div class="search-box">
        <Icon name="search" />
        <AppInput id="booking-search" v-model="search" type="search" label="" placeholder="Search this page" />
      </div>
    </div>
    <p class="search-hint">Search filters the currently loaded page; use the filters and pagination to find other records.</p>

    <div v-if="errorMessage" class="bookings-error" role="alert">
      <span>{{ errorMessage }}</span>
      <button type="button" @click="loadBookings(meta.current_page)">Retry</button>
    </div>

    <div class="table-shell">
      <div v-if="isLoading" class="table-loading" role="status">Loading bookings…</div>
      <div v-else-if="visibleBookings().length" class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Booking</th>
              <th>Customer</th>
              <th>Facility</th>
              <th>Vehicle</th>
              <th>Scheduled time</th>
              <th>Duration</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="booking in visibleBookings()" :key="booking.id">
              <td>
                <strong class="booking-reference">{{ booking.booking_reference }}</strong>
                <span class="secondary-cell">#{{ booking.id }}</span>
              </td>
              <td>
                <strong>{{ booking.customer?.name || 'Customer' }}</strong>
                <span class="secondary-cell">{{ booking.customer?.phone || 'No phone recorded' }}</span>
                <span v-if="booking.customer?.vehicle_plate_number" class="secondary-cell plate-number">
                  {{ booking.customer.vehicle_plate_number }}
                </span>
              </td>
              <td>{{ booking.facility?.name || 'Facility' }}</td>
              <td>{{ booking.vehicle_type?.name || '—' }}</td>
              <td>
                <strong>{{ formatDate(booking.planned_start_at) }}</strong>
                <span class="secondary-cell">Until {{ formatDate(booking.planned_end_at) }}</span>
              </td>
              <td>{{ formatDuration(booking.duration_minutes) }}</td>
              <td><span class="status-pill" :class="`status-${booking.booking_status}`">{{ booking.booking_status.replaceAll('_', ' ') }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else-if="search && bookings.length" class="empty-bookings">
        <Icon name="search" />
        <strong>No matches on this page</strong>
        <p>Try a different search, or move to another page.</p>
      </div>
      <div v-else class="empty-bookings">
        <Icon name="calendar" />
        <strong>No bookings found</strong>
        <p>Bookings matching these filters will appear here.</p>
      </div>
    </div>

    <div class="pagination-row">
      <span>Page {{ meta.current_page }} of {{ Math.max(meta.last_page, 1) }}</span>
      <div>
        <AppButton variant="secondary" size="sm" :disabled="isLoading || meta.current_page <= 1" @click="loadBookings(meta.current_page - 1)">
          Previous
        </AppButton>
        <AppButton variant="secondary" size="sm" :disabled="isLoading || meta.current_page >= meta.last_page" @click="loadBookings(meta.current_page + 1)">
          Next
        </AppButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.operator-bookings {
  display: grid;
  gap: 18px;
}

.page-heading,
.bookings-toolbar,
.pagination-row,
.filter-panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.page-heading h2 {
  margin: 0;
  font-size: clamp(24px, 3vw, 32px);
  letter-spacing: -.04em;
}

.eyebrow {
  margin: 0 0 7px;
  color: var(--color-primary);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .13em;
}

.muted-copy,
.bookings-toolbar p {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.booking-total {
  display: grid;
  justify-items: end;
  gap: 4px;
}

.booking-total strong {
  font-size: 21px;
}

.booking-total span {
  color: var(--color-text-muted);
  font-size: 10px;
}

.filter-panel,
.table-shell {
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.filter-panel {
  padding: 17px;
}

.filter-panel-heading {
  margin-bottom: 15px;
}

.filter-panel-heading > div {
  display: grid;
  gap: 4px;
}

.filter-panel-heading strong,
.bookings-toolbar h3 {
  margin: 0;
  font-size: 13px;
}

.filter-panel-heading span,
.bookings-toolbar p {
  color: var(--color-text-muted);
  font-size: 11px;
}

.clear-filters {
  border: 0;
  color: var(--color-primary);
  background: transparent;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.filter-controls {
  display: grid;
  grid-template-columns: repeat(4, minmax(115px, 1fr)) auto;
  align-items: end;
  gap: 12px;
}

.filter-controls :deep(.parkly-input-group) {
  min-width: 0;
}

.filter-controls :deep(.input-label),
.select-field > span {
  margin-bottom: 4px;
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 600;
}

.select-field {
  display: grid;
  gap: 0;
}

.select-field select {
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-size: 11px;
}

.bookings-toolbar {
  margin-top: 5px;
}

.bookings-toolbar h3 {
  font-size: 15px;
}

.bookings-toolbar p {
  margin-top: 5px;
}

.search-box {
  display: flex;
  width: min(100%, 260px);
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-surface);
}

.search-box > .parkly-sprite-icon {
  width: 16px;
  color: var(--color-text-muted);
}

.search-box :deep(.parkly-input-group) {
  flex: 1;
}

.search-box :deep(.input-wrapper) {
  border: 0;
  background: transparent;
}

.search-box :deep(.input-control) {
  height: 38px;
  padding-left: 0;
  font-size: 11px;
}

.search-hint {
  margin: -13px 0 0;
  color: var(--color-text-subtle);
  font-size: 9px;
  text-align: right;
}

.table-shell {
  min-height: 270px;
  overflow: hidden;
}

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 930px;
  border-collapse: collapse;
  text-align: left;
}

th {
  padding: 13px 15px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-subtle);
  background: var(--color-surface-subtle);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .06em;
  text-transform: uppercase;
}

td {
  max-width: 220px;
  padding: 14px 15px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: 12px;
  vertical-align: middle;
}

tbody tr:last-child td {
  border-bottom: 0;
}

td > strong,
.secondary-cell {
  display: block;
}

td > strong {
  font-size: 12px;
  font-weight: 650;
}

.booking-reference {
  color: var(--color-primary);
}

.secondary-cell {
  margin-top: 4px;
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plate-number {
  color: var(--color-text);
  font-weight: 700;
  letter-spacing: .04em;
}

.status-pill {
  display: inline-flex;
  padding: 5px 8px;
  border-radius: 99px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 10px;
  font-weight: 700;
  text-transform: capitalize;
  white-space: nowrap;
}

.status-confirmed,
.status-active,
.status-completed {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
}

.status-pending_payment {
  color: color-mix(in srgb, #b45309 82%, var(--color-text));
  background: rgba(234, 179, 8, .14);
}

.status-cancelled,
.status-failed {
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

.empty-bookings,
.table-loading {
  display: grid;
  min-height: 270px;
  justify-items: center;
  align-content: center;
  gap: 8px;
  padding: 25px;
  color: var(--color-text-muted);
  text-align: center;
}

.empty-bookings .parkly-sprite-icon {
  width: 23px;
  margin-bottom: 4px;
  color: var(--color-primary);
}

.empty-bookings strong {
  color: var(--color-text);
  font-size: 12px;
}

.empty-bookings p {
  margin: 0;
  font-size: 10px;
}

.table-loading {
  font-size: 12px;
}

.pagination-row {
  color: var(--color-text-muted);
  font-size: 11px;
}

.pagination-row > div {
  display: flex;
  gap: 8px;
}

.pagination-row :deep(.parkly-button) {
  font-size: 10px;
}

.bookings-error {
  display: flex;
  justify-content: space-between;
  padding: 11px 13px;
  border-radius: 9px;
  color: var(--color-danger);
  background: var(--color-danger-bg);
  font-size: 11px;
}

.bookings-error button {
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 950px) {
  .filter-controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-controls :deep(.parkly-button) {
    align-self: end;
  }
}

@media (max-width: 560px) {
  .page-heading {
    align-items: flex-start;
  }

  .booking-total {
    margin-top: 5px;
  }

  .filter-controls {
    grid-template-columns: 1fr 1fr;
  }

  .filter-controls :deep(.parkly-button) {
    grid-column: 1 / -1;
    justify-self: stretch;
  }

  .filter-panel {
    padding: 13px;
  }

  .bookings-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
  }

  .search-hint {
    margin-top: -13px;
    text-align: left;
  }

  .pagination-row {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
