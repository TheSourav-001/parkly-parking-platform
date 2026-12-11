<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '../../components/common/AppButton.vue'
import Icon from '../../components/icons/Icon.vue'
import { operatorService } from '../../services/operatorService'

const facilities = ref([])
const selectedFacilityId = ref('')
const availability = ref([])
const isLoadingFacilities = ref(true)
const isLoadingAvailability = ref(false)
const facilityError = ref('')
const availabilityError = ref('')
const isPreviewMode = operatorService.isPreviewMode()
const previewLastUpdated = ref(new Date().toISOString())
let availabilityRequestId = 0

const previewVehicleAvailability = [
  { id: 'motorcycle', name: 'Motorcycle', slug: 'motorcycle', total: 100, available: 41, occupied: 52, unavailable: 7 },
  { id: 'car', name: 'Car', slug: 'car', total: 180, available: 65, occupied: 99, unavailable: 16 },
  { id: 'suv', name: 'SUV', slug: 'suv', total: 85, available: 32, occupied: 45, unavailable: 8 },
  { id: 'microbus', name: 'Microbus', slug: 'microbus', total: 92, available: 34, occupied: 49, unavailable: 9 },
  { id: 'truck', name: 'Truck', slug: 'truck', total: 64, available: 24, occupied: 38, unavailable: 2 },
]

const previewFacilitySummaries = [
  { id: 201, name: 'Gulshan Central Parking', total: 245, available: 88, occupied: 138, unavailable: 19 },
  { id: 202, name: 'Dhanmondi Lake Garage', total: 164, available: 61, occupied: 91, unavailable: 12 },
  { id: 203, name: 'Banani Business Centre', total: 112, available: 47, occupied: 54, unavailable: 11 },
]

const selectedFacility = computed(() => facilities.value.find(
  facility => String(facility.id) === String(selectedFacilityId.value),
))

const dashboardAvailability = computed(() => {
  if (isPreviewMode) {
    return previewVehicleAvailability.map(item => ({
      id: item.id,
      vehicle_type: { name: item.name, slug: item.slug },
      total_slots: item.total,
      available_slots: item.available,
      occupied_slots: item.occupied,
      unavailable_slots: item.unavailable,
    }))
  }

  return availability.value.map(item => ({
    ...item,
    total_slots: Number(item.total_slots),
    available_slots: Number(item.available_slots),
    occupied_slots: null,
    unavailable_slots: Number(item.total_slots) - Number(item.available_slots),
  }))
})

const capacityTotals = computed(() => dashboardAvailability.value.reduce((totals, item) => {
  totals.total += item.total_slots
  totals.available += item.available_slots
  return totals
}, { total: 0, available: 0 }))

const occupiedSpaces = computed(() => isPreviewMode
  ? dashboardAvailability.value.reduce((total, item) => total + item.occupied_slots, 0)
  : null)

const unavailableSpaces = computed(() => dashboardAvailability.value.reduce(
  (total, item) => total + item.unavailable_slots,
  0,
))

const occupancyPercentage = computed(() => isPreviewMode && capacityTotals.value.total
  ? Math.round((occupiedSpaces.value / capacityTotals.value.total) * 1000) / 10
  : null)

const dashboardFacilities = computed(() => {
  if (isPreviewMode) return previewFacilitySummaries
  if (!selectedFacility.value) return []

  return [{
    id: selectedFacility.value.id,
    name: selectedFacility.value.name,
    total: capacityTotals.value.total,
    available: capacityTotals.value.available,
    occupied: null,
    unavailable: unavailableSpaces.value,
  }]
})

const latestAvailabilityUpdate = computed(() => isPreviewMode
  ? previewLastUpdated.value
  : availability.value.reduce((latest, item) => {
  const timestamp = Date.parse(item.last_updated_at)
  if (!Number.isFinite(timestamp) || (latest && timestamp <= latest.timestamp)) return latest
  return { value: item.last_updated_at, timestamp }
  }, null)?.value || '')

function errorText(error, fallback) {
  return error.response?.data?.message || error.message || fallback
}

function isValidAvailabilityResponse(rows) {
  return Array.isArray(rows) && rows.every((item) => {
    const total = Number(item?.total_slots)
    const available = Number(item?.available_slots)
    return Boolean(item?.vehicle_type?.name)
      && Number.isInteger(total)
      && Number.isInteger(available)
      && total >= 0
      && available >= 0
      && available <= total
  })
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value)
}

function percentage(value, total) {
  return total ? Math.max(0, Math.min(100, (value / total) * 100)) : 0
}

function formatDate(value) {
  if (!value) return 'No timestamp available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Timestamp unavailable'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function vehicleIcon(vehicleType) {
  const icons = {
    motorcycle: 'bike',
    suv: 'suv',
    truck: 'truck',
  }
  return icons[vehicleType?.slug] || 'car'
}

function refreshDashboard() {
  if (isPreviewMode) {
    previewLastUpdated.value = new Date().toISOString()
    return
  }
  loadAvailability(selectedFacilityId.value)
}

async function loadAvailability(facilityId = selectedFacilityId.value) {
  const requestId = ++availabilityRequestId
  availability.value = []
  availabilityError.value = ''

  if (!facilityId || isPreviewMode) {
    isLoadingAvailability.value = false
    return
  }

  isLoadingAvailability.value = true
  try {
    const rows = await operatorService.getAvailability(facilityId)
    if (requestId !== availabilityRequestId) return
    if (!isValidAvailabilityResponse(rows)) {
      throw new Error('Availability data returned in an unexpected format.')
    }
    availability.value = rows
  } catch (error) {
    if (requestId === availabilityRequestId) {
      availabilityError.value = errorText(error, 'Could not load availability for this facility.')
    }
  } finally {
    if (requestId === availabilityRequestId) isLoadingAvailability.value = false
  }
}

async function loadFacilities() {
  isLoadingFacilities.value = true
  facilityError.value = ''
  availabilityRequestId += 1
  availability.value = []
  availabilityError.value = ''
  selectedFacilityId.value = ''

  if (isPreviewMode) {
    isLoadingFacilities.value = false
    return
  }

  try {
    const response = await operatorService.getFacilities({ per_page: 100 })
    if (!Array.isArray(response?.data)) {
      throw new Error('Facility data returned in an unexpected format.')
    }

    facilities.value = response.data
    selectedFacilityId.value = String(facilities.value[0]?.id || '')
    if (selectedFacilityId.value) {
      await loadAvailability(selectedFacilityId.value)
    }
  } catch (error) {
    facilityError.value = errorText(error, 'Could not load your facilities.')
  } finally {
    isLoadingFacilities.value = false
  }
}

onMounted(loadFacilities)
</script>

<template>
  <section class="operator-occupancy-page">
    <header class="page-heading-row">
      <div>
        <p class="eyebrow">FACILITY OPERATIONS</p>
        <h2>Live Occupancy</h2>
        <p class="muted-copy">Review parking availability and occupancy across your facilities.</p>
      </div>
      <div v-if="isPreviewMode" class="occupancy-controls">
        <AppButton
          variant="secondary"
          size="md"
          type="button"
          aria-label="Refresh preview sample"
          @click="refreshDashboard"
        >
          <Icon name="refresh" />
          Refresh sample
        </AppButton>
      </div>
      <div v-else-if="facilities.length" class="occupancy-controls">
        <label class="facility-picker">
          <span>Selected facility</span>
          <select v-model="selectedFacilityId" aria-label="Select facility" @change="loadAvailability(selectedFacilityId)">
            <option v-for="facility in facilities" :key="facility.id" :value="String(facility.id)">
              {{ facility.name }}
            </option>
          </select>
        </label>
        <AppButton
          variant="secondary"
          size="md"
          type="button"
          aria-label="Refresh availability data"
          :loading="isLoadingAvailability"
          :disabled="!selectedFacilityId"
          @click="refreshDashboard"
        >
          <Icon name="refresh" />
          Refresh
        </AppButton>
      </div>
    </header>

    <div v-if="isPreviewMode" class="preview-notice" role="status">
      <span class="preview-badge">PREVIEW DATA</span>
      <p>Illustrative sample figures for demonstration only. They do not represent actual parking activity or live facility availability.</p>
    </div>

    <div v-if="!isPreviewMode && isLoadingFacilities" class="occupancy-state-panel" role="status">
      <span class="loading-spinner" />
      <p>Loading your facilities…</p>
    </div>

    <div v-else-if="!isPreviewMode && facilityError" class="occupancy-error" role="alert">
      <span>{{ facilityError }}</span>
      <AppButton variant="secondary" size="sm" type="button" @click="loadFacilities">Retry</AppButton>
    </div>

    <div v-else-if="!isPreviewMode && !facilities.length" class="occupancy-state-panel">
      <span class="state-icon"><Icon name="building" /></span>
      <h3>No facilities to monitor</h3>
      <p>Create a facility before viewing its reported availability.</p>
      <RouterLink to="/operator/facilities" class="occupancy-link">Go to My Facilities <Icon name="arrow" /></RouterLink>
    </div>

    <template v-else-if="isPreviewMode || selectedFacility">
      <div v-if="!isPreviewMode && availabilityError" class="occupancy-error" role="alert">
        <span>{{ availabilityError }}</span>
        <AppButton variant="secondary" size="sm" type="button" @click="loadAvailability(selectedFacilityId)">Retry</AppButton>
      </div>

      <div v-if="!isPreviewMode && isLoadingAvailability" class="occupancy-state-panel compact-state" role="status">
        <span class="loading-spinner" />
        <p>Loading reported availability…</p>
      </div>

      <template v-if="isPreviewMode || (!isLoadingAvailability && !availabilityError && availability.length)">
        <section class="occupancy-dashboard-panel">
          <div class="dashboard-panel-heading">
            <div>
              <p class="eyebrow">{{ isPreviewMode ? 'DEMONSTRATION SNAPSHOT' : 'REPORTED AVAILABILITY' }}</p>
              <h3>{{ isPreviewMode ? 'Network occupancy overview' : selectedFacility.name }}</h3>
            </div>
            <div class="snapshot-meta">
              <div class="occupancy-rate">
                <span>Occupancy</span>
                <strong>{{ occupancyPercentage === null ? 'Not reported' : `${occupancyPercentage}%` }}</strong>
              </div>
              <p class="last-updated">
                Last updated
                <time v-if="latestAvailabilityUpdate" :datetime="latestAvailabilityUpdate">
                  {{ formatDate(latestAvailabilityUpdate) }}
                </time>
                <span v-else>No timestamp available</span>
              </p>
            </div>
          </div>

          <p v-if="!isPreviewMode" class="production-data-note">
            The availability API reports total and available spaces only. Spaces not currently available are not confirmed occupied vehicles.
          </p>

          <div class="occupancy-summary-grid">
            <article class="summary-card">
              <span class="summary-icon tone-teal"><Icon name="building" /></span>
              <span class="summary-label">Total Capacity</span>
              <strong class="summary-value">{{ formatNumber(capacityTotals.total) }}</strong>
              <span class="summary-unit">spaces</span>
            </article>
            <article class="summary-card">
              <span class="summary-icon tone-green"><Icon name="check" /></span>
              <span class="summary-label">Available Spaces</span>
              <strong class="summary-value">{{ formatNumber(capacityTotals.available) }}</strong>
              <span class="summary-unit">reported available</span>
            </article>
            <article class="summary-card">
              <span class="summary-icon tone-red"><Icon name="car" /></span>
              <span class="summary-label">Occupied Spaces</span>
              <strong class="summary-value">{{ occupiedSpaces === null ? 'Not reported' : formatNumber(occupiedSpaces) }}</strong>
              <span class="summary-unit">{{ occupiedSpaces === null ? 'not provided by availability data' : 'illustrative sample' }}</span>
            </article>
            <article class="summary-card">
              <span class="summary-icon tone-grey"><Icon name="info" /></span>
              <span class="summary-label">Unavailable Spaces</span>
              <strong class="summary-value">{{ formatNumber(unavailableSpaces) }}</strong>
              <span class="summary-unit">{{ isPreviewMode ? 'illustrative unavailable' : 'capacity minus available' }}</span>
            </article>
          </div>
        </section>

        <section class="occupancy-dashboard-panel">
          <div class="dashboard-panel-heading section-heading">
            <div>
              <p class="eyebrow">CAPACITY BY VEHICLE TYPE</p>
              <h3>Vehicle occupancy</h3>
            </div>
            <span class="panel-caption">{{ dashboardAvailability.length }} vehicle types</span>
          </div>

          <div class="vehicle-occupancy-list">
            <article v-for="item in dashboardAvailability" :key="item.vehicle_type.slug" class="vehicle-occupancy-row">
              <div class="vehicle-row-heading">
                <span class="vehicle-icon"><Icon :name="vehicleIcon(item.vehicle_type)" /></span>
                <div class="vehicle-row-title">
                  <strong>{{ item.vehicle_type.name }}</strong>
                  <span>{{ formatNumber(item.total_slots) }} total spaces</span>
                </div>
                <strong class="vehicle-row-availability">{{ formatNumber(item.available_slots) }} available</strong>
              </div>

              <div
                class="occupancy-progress"
                role="img"
                :aria-label="`${item.vehicle_type.name}: ${item.available_slots} available, ${item.occupied_slots === null ? 'occupied spaces not reported' : `${item.occupied_slots} occupied`}, ${item.unavailable_slots} unavailable, of ${item.total_slots} total`"
              >
                <span class="progress-available" :style="{ width: `${percentage(item.available_slots, item.total_slots)}%` }" />
                <span v-if="item.occupied_slots !== null" class="progress-occupied" :style="{ width: `${percentage(item.occupied_slots, item.total_slots)}%` }" />
                <span class="progress-unavailable" :style="{ width: `${percentage(item.unavailable_slots, item.total_slots)}%` }" />
              </div>

              <dl class="vehicle-occupancy-stats">
                <div>
                  <dt>Total capacity</dt>
                  <dd>{{ formatNumber(item.total_slots) }}</dd>
                </div>
                <div>
                  <dt>Available</dt>
                  <dd>{{ formatNumber(item.available_slots) }}</dd>
                </div>
                <div>
                  <dt>Occupied</dt>
                  <dd>{{ item.occupied_slots === null ? 'Not reported' : formatNumber(item.occupied_slots) }}</dd>
                </div>
                <div>
                  <dt>Unavailable</dt>
                  <dd>{{ formatNumber(item.unavailable_slots) }}</dd>
                </div>
              </dl>
            </article>
          </div>

          <div class="availability-legend" aria-label="Availability legend">
            <strong>Availability legend</strong>
            <span><i class="legend-dot available-dot" />Available</span>
            <span><i class="legend-dot occupied-dot" />Occupied</span>
            <span><i class="legend-dot unavailable-dot" />Unavailable</span>
          </div>
        </section>

        <section class="occupancy-dashboard-panel facility-overview">
          <div class="dashboard-panel-heading section-heading">
            <div>
              <p class="eyebrow">FACILITY OVERVIEW</p>
              <h3>Occupancy by facility</h3>
            </div>
            <span class="panel-caption">{{ dashboardFacilities.length }} {{ dashboardFacilities.length === 1 ? 'facility' : 'facilities' }}</span>
          </div>

          <div class="facility-summary-list">
            <article v-for="facility in dashboardFacilities" :key="facility.id" class="facility-summary-row">
              <div class="facility-summary-heading">
                <span class="selected-facility-icon"><Icon name="building" /></span>
                <div class="facility-summary-name">
                  <strong>{{ facility.name }}</strong>
                  <span>{{ formatNumber(facility.total) }} spaces capacity</span>
                </div>
                <span class="facility-occupancy-rate">
                  {{ facility.occupied === null ? 'Occupancy not reported' : `${percentage(facility.occupied, facility.total).toFixed(1)}% occupied` }}
                </span>
              </div>
              <div
                class="occupancy-progress facility-progress"
                role="img"
                :aria-label="`${facility.name}: ${facility.available} available, ${facility.occupied === null ? 'occupancy not reported' : `${facility.occupied} occupied`}, ${facility.unavailable} unavailable, of ${facility.total} total`"
              >
                <span class="progress-available" :style="{ width: `${percentage(facility.available, facility.total)}%` }" />
                <span v-if="facility.occupied !== null" class="progress-occupied" :style="{ width: `${percentage(facility.occupied, facility.total)}%` }" />
                <span class="progress-unavailable" :style="{ width: `${percentage(facility.unavailable, facility.total)}%` }" />
              </div>
              <dl class="facility-summary-stats">
                <div><dt>Available</dt><dd>{{ formatNumber(facility.available) }}</dd></div>
                <div><dt>Occupied</dt><dd>{{ facility.occupied === null ? 'Not reported' : formatNumber(facility.occupied) }}</dd></div>
                <div><dt>Unavailable</dt><dd>{{ formatNumber(facility.unavailable) }}</dd></div>
              </dl>
            </article>
          </div>
        </section>
      </template>

      <div v-else-if="!isPreviewMode && !isLoadingAvailability && !availabilityError" class="occupancy-state-panel">
        <span class="state-icon"><Icon name="grid" /></span>
        <h3>No availability reported</h3>
        <p>No capacity records are available for {{ selectedFacility.name }} yet.</p>
        <RouterLink
          :to="{ path: '/operator/availability', query: { facility_id: selectedFacility.id } }"
          class="occupancy-link"
        >
          Update availability <Icon name="arrow" />
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
.operator-occupancy-page {
  display: grid;
  gap: 20px;
}

.page-heading-row,
.breakdown-heading,
.selected-facility-banner,
.vehicle-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.page-heading-row h2 {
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

.muted-copy {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.occupancy-controls {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.facility-picker {
  display: grid;
  min-width: 220px;
  gap: 5px;
}

.facility-picker > span {
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 600;
}

.facility-picker select {
  width: 100%;
  min-width: 0;
  height: 40px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-size: 11px;
}

.facility-picker select:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--color-ring) 35%, transparent);
  border-color: var(--color-border-focus);
}

.occupancy-notice,
.selected-facility-banner,
.summary-card,
.breakdown-panel,
.vehicle-breakdown-card,
.occupancy-state-panel,
.occupancy-error {
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.occupancy-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 15px;
  border-color: color-mix(in srgb, var(--color-primary) 24%, var(--color-border));
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.55;
}

.occupancy-notice > .parkly-sprite-icon {
  width: 17px;
  flex: 0 0 17px;
  margin-top: 1px;
  color: var(--color-primary);
}

.occupancy-notice p {
  margin: 0;
  color: inherit;
}

.occupancy-notice strong {
  color: var(--color-text);
}

.selected-facility-banner {
  justify-content: flex-start;
  padding: 14px 16px;
}

.selected-facility-icon,
.vehicle-icon,
.state-icon {
  display: grid;
  width: 39px;
  height: 39px;
  flex: 0 0 39px;
  place-items: center;
  border-radius: 11px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.selected-facility-icon .parkly-sprite-icon,
.vehicle-icon .parkly-sprite-icon {
  width: 19px;
  height: 19px;
}

.selected-facility-banner > div {
  display: grid;
  flex: 1;
  gap: 4px;
}

.selected-facility-banner > div > span {
  color: var(--color-text-muted);
  font-size: 10px;
}

.selected-facility-banner strong {
  font-size: 13px;
}

.facility-status {
  padding: 6px 9px;
  border-radius: 99px;
  color: color-mix(in srgb, #b45309 82%, var(--color-text));
  background: rgba(234, 179, 8, .14);
  font-size: 9px;
  font-weight: 700;
}

.facility-status.is-active {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
}

.occupancy-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.summary-card {
  display: grid;
  min-width: 0;
  justify-items: start;
  gap: 7px;
  padding: 18px;
  border-radius: 8px;
  border-block-start: 2px solid var(--card-rule);
  font-variant-numeric: tabular-nums;
}

.summary-icon {
  display: grid;
  width: 37px;
  height: 37px;
  place-items: center;
  border-radius: 11px;
}

.summary-icon .parkly-sprite-icon {
  width: 18px;
  height: 18px;
}

.tone-teal {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.tone-green {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
}

.tone-amber {
  color: color-mix(in srgb, #b45309 82%, var(--color-text));
  background: rgba(245, 158, 11, .13);
}

.summary-label {
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 600;
}

.summary-value {
  font-size: 29px;
  letter-spacing: -.04em;
}

.summary-unit {
  color: var(--color-text-subtle);
  font-size: 10px;
}

.breakdown-panel {
  padding: 18px;
}

.breakdown-heading {
  align-items: flex-end;
  margin-bottom: 15px;
}

.breakdown-heading h3 {
  margin: 0;
  font-size: 17px;
}

.last-updated {
  display: grid;
  justify-items: end;
  gap: 4px;
  margin: 0;
  color: var(--color-text-muted);
  font-size: 10px;
  text-align: right;
}

.last-updated time,
.last-updated span {
  color: var(--color-text);
  font-weight: 600;
}

.vehicle-breakdown-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 12px;
}

.vehicle-breakdown-card {
  overflow: hidden;
  box-shadow: none;
}

.vehicle-card-heading {
  justify-content: flex-start;
  padding: 13px 14px;
  border-bottom: 1px solid var(--color-border);
}

.vehicle-icon {
  width: 34px;
  height: 34px;
  flex-basis: 34px;
}

.vehicle-card-heading h4 {
  margin: 0;
  font-size: 13px;
}

.vehicle-capacity-list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 5px 14px;
}

.vehicle-capacity-list > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid var(--color-border);
  font-size: 11px;
}

.vehicle-capacity-list > div:last-child {
  border-bottom: 0;
}

.vehicle-capacity-list dt {
  color: var(--color-text-muted);
}

.vehicle-capacity-list dd {
  margin: 0;
  color: var(--color-text);
  font-weight: 700;
}

.occupancy-state-panel {
  display: grid;
  min-height: 220px;
  justify-items: center;
  align-content: center;
  gap: 8px;
  padding: 25px;
  text-align: center;
}

.occupancy-state-panel p {
  max-width: 390px;
  margin: 0;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.5;
}

.occupancy-state-panel h3 {
  margin: 0;
  font-size: 15px;
}

.state-icon {
  margin-bottom: 4px;
}

.state-icon .parkly-sprite-icon {
  width: 19px;
  height: 19px;
}

.compact-state {
  min-height: 150px;
  box-shadow: none;
}

.loading-spinner {
  width: 25px;
  height: 25px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: occupancy-spin .7s linear infinite;
}

.occupancy-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 13px;
  border-color: color-mix(in srgb, var(--color-danger) 25%, var(--color-border));
  color: var(--color-danger);
  background: var(--color-danger-bg);
  font-size: 11px;
}

.occupancy-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.occupancy-link .parkly-sprite-icon {
  width: 14px;
}

@keyframes occupancy-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 760px) {
  .page-heading-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .occupancy-controls {
    width: 100%;
  }

  .facility-picker {
    flex: 1;
    min-width: 0;
  }

  .occupancy-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .summary-card:last-child {
    grid-column: 1 / -1;
  }
}

@media (max-width: 480px) {
  .occupancy-controls {
    align-items: stretch;
    flex-direction: column;
  }

  .occupancy-controls :deep(.parkly-button) {
    width: 100%;
  }

  .occupancy-summary-grid {
    grid-template-columns: 1fr;
  }

  .summary-card:last-child {
    grid-column: auto;
  }

  .summary-card {
    grid-template-columns: auto 1fr;
    align-items: center;
    column-gap: 12px;
  }

  .summary-icon {
    grid-row: span 3;
  }

  .summary-value {
    font-size: 24px;
  }

  .breakdown-panel {
    padding: 14px;
  }

  .breakdown-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .last-updated {
    justify-items: start;
    text-align: left;
  }

  .selected-facility-banner {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .facility-status {
    margin-left: 52px;
  }
}

.preview-notice {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  border-radius: 14px;
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
  box-shadow: var(--shadow-sm);
}

.preview-notice p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.5;
}

.preview-badge {
  flex: 0 0 auto;
  padding: 6px 9px;
  border-radius: 99px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .08em;
}

.occupancy-dashboard-panel,
.summary-card,
.occupancy-state-panel,
.occupancy-error {
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.occupancy-dashboard-panel {
  min-width: 0;
  padding: 20px;
}

.dashboard-panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.dashboard-panel-heading h3 {
  margin: 0;
  font-size: 17px;
  letter-spacing: -.025em;
}

.snapshot-meta {
  display: flex;
  align-items: center;
  gap: 24px;
}

.occupancy-rate {
  display: grid;
  gap: 4px;
  text-align: right;
}

.occupancy-rate span,
.occupancy-rate strong {
  white-space: nowrap;
}

.occupancy-rate span,
.panel-caption {
  color: var(--color-text-muted);
  font-size: 10px;
}

.occupancy-rate strong {
  color: var(--color-primary);
  font-size: 18px;
}

.production-data-note {
  margin: 14px 0 0;
  padding: 10px 12px;
  border-radius: 9px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 11px;
  line-height: 1.5;
}

.occupancy-summary-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 18px;
}

.summary-card:last-child {
  grid-column: auto;
}

.tone-red {
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

.tone-grey {
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
}

.summary-unit {
  line-height: 1.4;
}

.section-heading {
  margin-bottom: 16px;
}

.vehicle-occupancy-list,
.facility-summary-list {
  display: grid;
  gap: 0;
}

.vehicle-occupancy-row,
.facility-summary-row {
  min-width: 0;
  padding: 16px 0;
  border-top: 1px solid var(--color-border);
}

.vehicle-row-heading,
.facility-summary-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.vehicle-icon {
  width: 36px;
  height: 36px;
  flex-basis: 36px;
}

.vehicle-row-title,
.facility-summary-name {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 4px;
}

.vehicle-row-title strong,
.facility-summary-name strong {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vehicle-row-title span,
.facility-summary-name span,
.facility-occupancy-rate {
  color: var(--color-text-muted);
  font-size: 10px;
}

.vehicle-row-availability {
  flex: 0 0 auto;
  color: var(--color-success);
  font-size: 11px;
}

.occupancy-progress {
  display: flex;
  height: 9px;
  overflow: hidden;
  margin: 12px 0 10px 48px;
  border-radius: 99px;
  background: var(--color-surface-subtle);
}

.occupancy-progress > span {
  height: 100%;
  transition: width .25s ease;
}

.progress-available,
.available-dot {
  background: var(--color-success);
}

.progress-occupied,
.occupied-dot {
  background: var(--color-danger);
}

.progress-unavailable,
.unavailable-dot {
  background: #9ca3af;
}

.vehicle-occupancy-stats,
.facility-summary-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0 0 0 48px;
}

.facility-summary-stats {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-left: 51px;
}

.vehicle-occupancy-stats > div,
.facility-summary-stats > div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 10px;
}

.vehicle-occupancy-stats dt,
.facility-summary-stats dt {
  color: var(--color-text-muted);
}

.vehicle-occupancy-stats dd,
.facility-summary-stats dd {
  margin: 0;
  color: var(--color-text);
  font-weight: 700;
}

.availability-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--color-border);
}

.availability-legend strong {
  margin-right: 4px;
  font-size: 10px;
}

.availability-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-muted);
  font-size: 10px;
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.facility-summary-heading {
  min-height: 39px;
}

.facility-occupancy-rate {
  flex: 0 0 auto;
  font-weight: 600;
}

.facility-progress {
  margin-left: 51px;
}

.last-updated {
  display: grid;
  justify-items: end;
  gap: 4px;
  margin: 0;
  color: var(--color-text-muted);
  font-size: 10px;
  text-align: right;
}

.last-updated time,
.last-updated span {
  color: var(--color-text);
  font-weight: 600;
}

@media (max-width: 1050px) {
  .occupancy-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .dashboard-panel-heading {
    align-items: flex-start;
  }

  .snapshot-meta {
    align-items: flex-end;
    flex-direction: column;
    gap: 10px;
  }
}

@media (max-width: 480px) {
  .occupancy-summary-grid {
    grid-template-columns: 1fr;
  }

  .occupancy-dashboard-panel {
    padding: 14px;
  }

  .dashboard-panel-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .snapshot-meta {
    align-items: flex-start;
  }

  .occupancy-rate {
    text-align: left;
  }

  .preview-notice {
    align-items: flex-start;
    flex-direction: column;
  }

  .vehicle-row-heading,
  .facility-summary-heading {
    align-items: flex-start;
  }

  .vehicle-row-availability,
  .facility-occupancy-rate {
    max-width: 100px;
    text-align: right;
    white-space: normal;
  }

  .occupancy-progress,
  .vehicle-occupancy-stats,
  .facility-progress,
  .facility-summary-stats {
    margin-left: 0;
  }

  .vehicle-occupancy-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 8px;
  }

  .vehicle-occupancy-stats > div,
  .facility-summary-stats > div {
    font-size: 9px;
  }

  .availability-legend {
    gap: 10px;
  }

  .availability-legend strong {
    flex-basis: 100%;
  }
}
</style>
