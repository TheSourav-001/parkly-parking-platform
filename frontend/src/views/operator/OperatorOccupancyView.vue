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
let availabilityRequestId = 0

const selectedFacility = computed(() => facilities.value.find(
  facility => String(facility.id) === String(selectedFacilityId.value),
))

const capacityTotals = computed(() => availability.value.reduce((totals, item) => {
  totals.total += Number(item.total_slots)
  totals.available += Number(item.available_slots)
  return totals
}, { total: 0, available: 0 }))

const unavailableSpaces = computed(() => capacityTotals.value.total - capacityTotals.value.available)

const latestAvailabilityUpdate = computed(() => availability.value.reduce((latest, item) => {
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
        <p class="muted-copy">Review reported parking capacity across your facilities.</p>
      </div>
      <div v-if="facilities.length" class="occupancy-controls">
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
          :disabled="isPreviewMode || !selectedFacilityId"
          @click="loadAvailability(selectedFacilityId)"
        >
          <Icon name="refresh" />
          Refresh
        </AppButton>
      </div>
    </header>

    <div v-if="isPreviewMode" class="occupancy-notice" role="status">
      <Icon name="info" />
      <p>Occupancy figures are not shown in preview mode. This page requires live availability responses; sample workspace values are not used here.</p>
    </div>

    <div v-else-if="isLoadingFacilities" class="occupancy-state-panel" role="status">
      <span class="loading-spinner" />
      <p>Loading your facilities…</p>
    </div>

    <div v-else-if="facilityError" class="occupancy-error" role="alert">
      <span>{{ facilityError }}</span>
      <AppButton variant="secondary" size="sm" type="button" @click="loadFacilities">Retry</AppButton>
    </div>

    <div v-else-if="!facilities.length" class="occupancy-state-panel">
      <span class="state-icon"><Icon name="building" /></span>
      <h3>No facilities to monitor</h3>
      <p>Create a facility before viewing its reported availability.</p>
      <RouterLink to="/operator/facilities" class="occupancy-link">Go to My Facilities <Icon name="arrow" /></RouterLink>
    </div>

    <template v-else-if="selectedFacility">
      <div v-if="availabilityError" class="occupancy-error" role="alert">
        <span>{{ availabilityError }}</span>
        <AppButton variant="secondary" size="sm" type="button" @click="loadAvailability(selectedFacilityId)">Retry</AppButton>
      </div>

      <div v-if="isLoadingAvailability" class="occupancy-state-panel compact-state" role="status">
        <span class="loading-spinner" />
        <p>Loading reported availability…</p>
      </div>

      <template v-else-if="!availabilityError && availability.length">
        <div class="selected-facility-banner">
          <span class="selected-facility-icon"><Icon name="building" /></span>
          <div>
            <span>Availability for</span>
            <strong>{{ selectedFacility.name }}</strong>
          </div>
          <span class="facility-status" :class="{ 'is-active': selectedFacility.is_active }">
            {{ selectedFacility.is_active ? 'Publicly active' : 'Inactive · not listed' }}
          </span>
        </div>

        <div class="occupancy-notice" role="note">
          <Icon name="info" />
          <p>
            <strong>Operator-reported availability.</strong>
            “Spaces not currently available” is total capacity minus the reported available spaces. It does not confirm that a vehicle is parked, and this page is not sensor-based or live tracking.
          </p>
        </div>

        <div class="occupancy-summary-grid">
          <article class="summary-card">
            <span class="summary-icon tone-teal"><Icon name="building" /></span>
            <span class="summary-label">Total reported capacity</span>
            <strong class="summary-value">{{ formatNumber(capacityTotals.total) }}</strong>
            <span class="summary-unit">spaces</span>
          </article>
          <article class="summary-card">
            <span class="summary-icon tone-green"><Icon name="check" /></span>
            <span class="summary-label">Available spaces</span>
            <strong class="summary-value">{{ formatNumber(capacityTotals.available) }}</strong>
            <span class="summary-unit">reported available</span>
          </article>
          <article class="summary-card">
            <span class="summary-icon tone-amber"><Icon name="info" /></span>
            <span class="summary-label">Spaces not currently available</span>
            <strong class="summary-value">{{ formatNumber(unavailableSpaces) }}</strong>
            <span class="summary-unit">capacity minus available</span>
          </article>
        </div>

        <section class="breakdown-panel">
          <div class="breakdown-heading">
            <div>
              <p class="eyebrow">CAPACITY BY VEHICLE TYPE</p>
              <h3>Reported availability</h3>
            </div>
            <p class="last-updated">
              Last availability update
              <time v-if="latestAvailabilityUpdate" :datetime="latestAvailabilityUpdate">
                {{ formatDate(latestAvailabilityUpdate) }}
              </time>
              <span v-else>No timestamp available</span>
            </p>
          </div>

          <div class="vehicle-breakdown-grid">
            <article v-for="item in availability" :key="item.vehicle_type.slug" class="vehicle-breakdown-card">
              <div class="vehicle-card-heading">
                <span class="vehicle-icon"><Icon :name="vehicleIcon(item.vehicle_type)" /></span>
                <h4>{{ item.vehicle_type.name }}</h4>
              </div>
              <dl class="vehicle-capacity-list">
                <div>
                  <dt>Total reported</dt>
                  <dd>{{ formatNumber(Number(item.total_slots)) }}</dd>
                </div>
                <div>
                  <dt>Available</dt>
                  <dd>{{ formatNumber(Number(item.available_slots)) }}</dd>
                </div>
                <div>
                  <dt>Not currently available</dt>
                  <dd>{{ formatNumber(Number(item.total_slots) - Number(item.available_slots)) }}</dd>
                </div>
              </dl>
            </article>
          </div>
        </section>
      </template>

      <div v-else-if="!isLoadingAvailability && !availabilityError" class="occupancy-state-panel">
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
</style>
