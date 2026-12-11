<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '../../components/common/AppButton.vue'
import AppInput from '../../components/common/AppInput.vue'
import Icon from '../../components/icons/Icon.vue'
import { operatorService } from '../../services/operatorService'
import { operatorPreviewNotice } from '../../services/operatorPreview'

const route = useRoute()
const router = useRouter()
const facilities = ref([])
const vehicleTypes = ref([])
const rates = ref([])
const availability = ref([])
const history = ref([])
const historyMeta = ref({ current_page: 1, total: 0, last_page: 1 })
const selectedFacilityId = ref('')
const isLoadingFacilities = ref(true)
const isLoadingDetails = ref(false)
const errorMessage = ref('')
const noticeMessage = ref('')
const rateErrors = reactive({})
const availabilityErrors = reactive({})
const savingRateId = ref(null)
const savingAvailabilityId = ref(null)
const rateForms = ref({})
const availabilityForms = ref({})
const operatorPreviewMode = operatorService.isPreviewMode()

const selectedFacility = computed(() => facilities.value.find(
  facility => String(facility.id) === String(selectedFacilityId.value),
))

const vehicleRows = computed(() => vehicleTypes.value.map((type) => ({
  type,
  rates: rates.value.filter(rate => Number(rate.vehicle_type?.id) === Number(type.id)),
  availability: availability.value.find(item => Number(item.vehicle_type?.id) === Number(type.id)) || null,
})))

function errorText(error, fallback) {
  return error.response?.data?.message || error.message || fallback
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

function setForms() {
  const nextRateForms = {}
  const nextAvailabilityForms = {}
  for (const type of vehicleTypes.value) {
    const typeRates = rates.value.filter(rate => Number(rate.vehicle_type?.id) === Number(type.id))
    const rate = typeRates[0]
    nextRateForms[type.id] = {
      rate_amount: rate?.rate_amount ?? '',
      rate_unit: rate?.rate_unit ?? 'hour',
      min_charge_amount: rate?.min_charge_amount ?? '0.00',
    }

    const item = availability.value.find(row => Number(row.vehicle_type?.id) === Number(type.id))
    nextAvailabilityForms[type.id] = {
      total_slots: item?.total_slots ?? '',
      available_slots: item?.available_slots ?? '',
      change_reason: '',
    }
  }
  rateForms.value = nextRateForms
  availabilityForms.value = nextAvailabilityForms
}

async function loadFacilityDetails(facilityId) {
  if (!facilityId) {
    rates.value = []
    availability.value = []
    history.value = []
    setForms()
    return
  }

  isLoadingDetails.value = true
  errorMessage.value = ''
  try {
    const [rateData, availabilityData, historyResponse] = await Promise.all([
      operatorService.getRates(facilityId),
      operatorService.getAvailability(facilityId),
      operatorService.getAvailabilityHistory(facilityId, { page: 1, per_page: 15 }),
    ])
    rates.value = rateData || []
    availability.value = availabilityData || []
    history.value = historyResponse.data || []
    historyMeta.value = historyResponse.meta || { current_page: 1, total: history.value.length, last_page: 1 }
    setForms()
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load pricing and availability for this facility.')
  } finally {
    isLoadingDetails.value = false
  }
}

async function loadInitialData() {
  isLoadingFacilities.value = true
  errorMessage.value = ''
  try {
    const [facilityResponse, types] = await Promise.all([
      operatorService.getFacilities({ per_page: 100 }),
      operatorService.getVehicleTypes(),
    ])
    facilities.value = facilityResponse.data || []
    vehicleTypes.value = types || []
    setForms()
    const queryFacilityId = String(route.query.facility_id || '')
    selectedFacilityId.value = facilities.value.some(item => String(item.id) === queryFacilityId)
      ? queryFacilityId
      : String(facilities.value[0]?.id || '')
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load your facilities and vehicle types.')
  } finally {
    isLoadingFacilities.value = false
  }
}

watch(selectedFacilityId, async (facilityId) => {
  if (!facilityId) return
  const query = { ...route.query, facility_id: facilityId }
  await router.replace({ query })
  await loadFacilityDetails(facilityId)
})

watch(() => route.query.facility_id, (facilityId) => {
  if (facilityId && facilities.value.some(item => String(item.id) === String(facilityId))) {
    selectedFacilityId.value = String(facilityId)
  }
})

async function saveRate(type) {
  savingRateId.value = type.id
  rateErrors[type.id] = ''
  try {
    const form = rateForms.value[type.id]
    if (form.rate_amount === '' || !Number.isFinite(Number(form.rate_amount)) || Number(form.rate_amount) < 0
      || form.min_charge_amount === '' || !Number.isFinite(Number(form.min_charge_amount)) || Number(form.min_charge_amount) < 0) {
      rateErrors[type.id] = 'Enter non-negative values for the rate and minimum charge.'
      return
    }

    const saved = await operatorService.saveRate(selectedFacilityId.value, {
      vehicle_type_id: type.id,
      rate_amount: Number(form.rate_amount),
      rate_unit: form.rate_unit,
      min_charge_amount: Number(form.min_charge_amount || 0),
    })
    const index = rates.value.findIndex(rate =>
      Number(rate.vehicle_type?.id) === Number(type.id) && rate.rate_unit === saved.rate_unit)
    if (index >= 0) rates.value.splice(index, 1, saved)
    else rates.value.push(saved)
    rateForms.value[type.id].rate_amount = saved.rate_amount
    rateForms.value[type.id].min_charge_amount = saved.min_charge_amount
    noticeMessage.value = `${type.name} rate saved and submitted for verification.`
  } catch (error) {
    const messages = error.response?.data?.errors
    rateErrors[type.id] = messages
      ? Object.values(messages).flat().join(' ')
      : errorText(error, 'Could not save this vehicle rate.')
  } finally {
    savingRateId.value = null
  }
}

async function saveAvailability(type) {
  savingAvailabilityId.value = type.id
  availabilityErrors[type.id] = ''
  try {
    const form = availabilityForms.value[type.id]
    const total = Number(form.total_slots)
    const available = Number(form.available_slots)
    if (form.total_slots === '' || form.available_slots === ''
      || !Number.isInteger(total) || !Number.isInteger(available)
      || total < 0 || available < 0 || available > total) {
      availabilityErrors[type.id] = 'Enter whole-number capacities; available spaces must be between zero and total capacity.'
      return
    }

    const saved = await operatorService.updateAvailability(
      selectedFacilityId.value,
      type.id,
      {
        total_slots: total,
        available_slots: available,
        change_reason: form.change_reason.trim() || undefined,
      },
    )
    const index = availability.value.findIndex(item =>
      Number(item.vehicle_type?.id) === Number(type.id))
    if (index >= 0) availability.value.splice(index, 1, saved)
    else availability.value.push(saved)
    form.total_slots = saved.total_slots
    form.available_slots = saved.available_slots
    form.change_reason = ''
    await loadHistory()
    noticeMessage.value = saved.changed
      ? `${type.name} availability updated.`
      : 'No availability changes were needed.'
  } catch (error) {
    const messages = error.response?.data?.errors
    availabilityErrors[type.id] = messages
      ? Object.values(messages).flat().join(' ')
      : errorText(error, 'Could not update availability.')
  } finally {
    savingAvailabilityId.value = null
  }
}

async function loadHistory(page = 1) {
  if (!selectedFacilityId.value) return
  try {
    const response = await operatorService.getAvailabilityHistory(selectedFacilityId.value, { page, per_page: 15 })
    history.value = response.data || []
    historyMeta.value = response.meta || { current_page: 1, total: history.value.length, last_page: 1 }
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not refresh availability history.')
  }
}

onMounted(loadInitialData)
</script>

<template>
  <section class="operator-availability-page">
    <div class="page-heading-row">
      <div>
        <p class="eyebrow">FACILITY OPERATIONS</p>
        <h2>Pricing & availability</h2>
        <p class="muted-copy">Maintain vehicle rates and report real-time parking capacity.</p>
      </div>
      <label v-if="facilities.length" class="facility-picker">
        <span>Selected facility</span>
        <select v-model="selectedFacilityId" aria-label="Select facility">
          <option v-for="facility in facilities" :key="facility.id" :value="String(facility.id)">{{ facility.name }}</option>
        </select>
      </label>
    </div>

    <div v-if="operatorPreviewMode" class="preview-data-banner" role="note">
      <strong>PREVIEW DATA</strong>
      <span>{{ operatorPreviewNotice }}</span>
    </div>

    <div v-if="noticeMessage" class="notice-banner" role="status">
      <Icon name="check" />
      <span>{{ noticeMessage }}</span>
      <button type="button" aria-label="Dismiss message" @click="noticeMessage = ''">×</button>
    </div>
    <div v-if="errorMessage" class="notice-banner is-error" role="alert">
      <span>{{ errorMessage }}</span>
      <button type="button" @click="selectedFacilityId && loadFacilityDetails(selectedFacilityId)">Retry</button>
    </div>

    <div v-if="isLoadingFacilities || isLoadingDetails" class="loading-panel" role="status">
      <span class="loading-spinner" />
      <p>{{ isLoadingFacilities ? 'Loading your facilities…' : 'Loading facility details…' }}</p>
    </div>

    <div v-else-if="!facilities.length" class="empty-panel">
      <span class="empty-icon"><Icon name="building" /></span>
      <h3>No facilities to manage</h3>
      <p>Create a facility first to configure vehicle rates and parking capacity.</p>
      <RouterLink to="/operator/facilities" class="text-link">Go to My Facilities <Icon name="arrow" /></RouterLink>
    </div>

    <template v-else-if="selectedFacility">
      <div class="selected-facility-banner">
        <div class="selected-facility-icon"><Icon name="building" /></div>
        <div>
          <span>Managing facility</span>
          <strong>{{ selectedFacility.name }}</strong>
        </div>
        <span class="facility-status" :class="{ 'is-active': selectedFacility.is_active }">
          {{ selectedFacility.is_active ? 'Publicly active' : 'Inactive · not listed' }}
        </span>
      </div>

      <section class="vehicle-management-section">
        <div class="section-title">
          <div>
            <p class="eyebrow">BY VEHICLE TYPE</p>
            <h3>Rates and available spaces</h3>
          </div>
          <p>Saved rate changes are marked for Parkly verification before publishing.</p>
        </div>

        <div v-if="vehicleRows.length" class="vehicle-management-grid">
          <article v-for="row in vehicleRows" :key="row.type.id" class="vehicle-management-card">
            <div class="vehicle-card-heading">
              <span class="vehicle-icon"><Icon :name="row.type.slug === 'motorcycle' ? 'bike' : row.type.slug === 'truck' ? 'truck' : 'car'" /></span>
              <div>
                <h4>{{ row.type.name }}</h4>
                <span>{{ row.type.slug }}</span>
              </div>
            </div>

            <div class="rate-editor">
              <div class="editor-heading">
                <strong>Parking rate</strong>
                <span v-if="row.rates.length" class="rate-approval-state">
                  {{ row.rates[0].is_active ? 'Active' : row.rates[0].verification_status?.replaceAll('_', ' ') || 'Inactive' }}
                </span>
              </div>
              <div class="rate-form-grid">
                <AppInput
                  :id="`rate-amount-${row.type.id}`"
                  v-model="rateForms[row.type.id].rate_amount"
                  type="number"
                  label="Rate amount"
                  placeholder="0.00"
                />
                <label class="compact-select">
                  <span>Rate unit</span>
                  <select v-model="rateForms[row.type.id].rate_unit">
                    <option value="hour">Per hour</option>
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </label>
                <AppInput
                  :id="`min-charge-${row.type.id}`"
                  v-model="rateForms[row.type.id].min_charge_amount"
                  type="number"
                  label="Minimum charge"
                  placeholder="0.00"
                />
              </div>
              <div v-if="rateErrors[row.type.id]" class="inline-error" role="alert">{{ rateErrors[row.type.id] }}</div>
              <AppButton
                variant="secondary"
                size="sm"
                :loading="savingRateId === row.type.id"
                :disabled="operatorPreviewMode || savingRateId !== null"
                @click="saveRate(row.type)"
              >
                Save rate
              </AppButton>
              <div v-if="row.rates.length > 1" class="other-rates">
                Other recorded rates:
                <span v-for="rate in row.rates.slice(1)" :key="rate.id">
                  {{ rate.currency }} {{ Number(rate.rate_amount).toFixed(2) }} / {{ rate.rate_unit }}
                </span>
              </div>
            </div>

            <div class="availability-editor">
              <div class="editor-heading">
                <strong>Parking capacity</strong>
                <span v-if="row.availability" class="availability-stamp">
                  Updated {{ formatDate(row.availability.last_updated_at) }}
                </span>
              </div>
              <div class="availability-form-grid">
                <AppInput
                  :id="`total-slots-${row.type.id}`"
                  v-model="availabilityForms[row.type.id].total_slots"
                  type="number"
                  label="Total capacity"
                  placeholder="0"
                />
                <AppInput
                  :id="`available-slots-${row.type.id}`"
                  v-model="availabilityForms[row.type.id].available_slots"
                  type="number"
                  label="Available now"
                  placeholder="0"
                />
              </div>
              <AppInput
                :id="`availability-reason-${row.type.id}`"
                v-model="availabilityForms[row.type.id].change_reason"
                label="Update note (optional)"
                placeholder="e.g. Level 2 temporarily closed"
              />
              <div v-if="availabilityErrors[row.type.id]" class="inline-error" role="alert">
                {{ availabilityErrors[row.type.id] }}
              </div>
              <AppButton
                variant="primary"
                size="sm"
                :loading="savingAvailabilityId === row.type.id"
                :disabled="operatorPreviewMode || savingAvailabilityId !== null"
                @click="saveAvailability(row.type)"
              >
                Update availability
              </AppButton>
            </div>
          </article>
        </div>
        <div v-else class="empty-panel compact">
          <h3>No active vehicle types available</h3>
          <p>Vehicle categories are managed by Parkly.</p>
        </div>
      </section>

      <section class="history-panel">
        <div class="section-title">
          <div>
            <p class="eyebrow">AUDIT TRAIL</p>
            <h3>Availability history</h3>
          </div>
          <span class="history-count">Showing {{ history.length }} of {{ historyMeta.total }} updates</span>
        </div>
        <div v-if="history.length" class="history-table-wrap">
          <table class="history-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Available spaces</th>
                <th>Change note</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in history" :key="item.id">
                <td>{{ item.vehicle_type?.name || 'Vehicle' }}</td>
                <td><strong>{{ item.old_available_slots }}</strong><span class="history-arrow">→</span><strong>{{ item.new_available_slots }}</strong></td>
                <td>{{ item.change_reason || '—' }}</td>
                <td>{{ formatDate(item.created_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="history-empty">Availability changes for this facility will be recorded here.</div>
        <div v-if="historyMeta.last_page > 1" class="history-pagination">
          <AppButton
            variant="secondary"
            size="sm"
            :disabled="historyMeta.current_page <= 1"
            @click="loadHistory(historyMeta.current_page - 1)"
          >
            Newer
          </AppButton>
          <span>Page {{ historyMeta.current_page }} of {{ historyMeta.last_page }}</span>
          <AppButton
            variant="secondary"
            size="sm"
            :disabled="historyMeta.current_page >= historyMeta.last_page"
            @click="loadHistory(historyMeta.current_page + 1)"
          >
            Older
          </AppButton>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.operator-availability-page {
  display: grid;
  gap: 20px;
}

.operator-availability-page > * {
  min-width: 0;
}

.page-heading-row,
.section-title,
.selected-facility-banner,
.vehicle-card-heading,
.editor-heading {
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

.facility-picker,
.compact-select {
  display: grid;
  min-width: 190px;
  gap: 5px;
}

.facility-picker > span,
.compact-select > span {
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 600;
}

.facility-picker select,
.compact-select select {
  width: 100%;
  min-width: 0;
  max-width: 100%;
  height: 40px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-size: 11px;
}

.selected-facility-banner,
.vehicle-management-card,
.history-panel,
.empty-panel,
.loading-panel {
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.selected-facility-banner {
  justify-content: flex-start;
  padding: 14px 16px;
}

.selected-facility-icon,
.vehicle-icon,
.empty-icon {
  display: grid;
  width: 39px;
  height: 39px;
  flex: 0 0 39px;
  place-items: center;
  border-radius: 11px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.selected-facility-icon .parkly-sprite-icon {
  width: 19px;
}

.selected-facility-banner > div:nth-child(2) {
  display: grid;
  flex: 1;
  gap: 4px;
}

.selected-facility-banner > div:nth-child(2) span {
  color: var(--color-text-muted);
  font-size: 9px;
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

.vehicle-management-section,
.history-panel {
  padding: 18px;
}

.section-title {
  align-items: flex-end;
  margin-bottom: 15px;
  font-family: var(--font-display);
  font-weight: 500;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.section-title h3 {
  margin: 0;
  font-size: 17px;
}

.section-title > p {
  max-width: 330px;
  margin: 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.5;
  text-align: right;
}

.vehicle-management-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 14px;
}

.preview-data-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 24%, var(--color-border));
  border-radius: 12px;
  color: var(--color-text-muted);
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
  font-size: 11px;
  line-height: 1.5;
}

.preview-data-banner strong {
  flex: 0 0 auto;
  color: var(--color-primary);
  font-size: 9px;
  letter-spacing: .08em;
}

.vehicle-management-card {
  overflow: hidden;
}

.vehicle-card-heading {
  justify-content: flex-start;
  padding: 15px;
  border-bottom: 1px solid var(--color-border);
}

.vehicle-icon {
  width: 35px;
  height: 35px;
}

.vehicle-icon .parkly-sprite-icon {
  width: 19px;
}

.vehicle-card-heading h4 {
  margin: 0;
  font-size: 14px;
}

.vehicle-card-heading span:not(.vehicle-icon) {
  display: block;
  margin-top: 3px;
  color: var(--color-text-muted);
  font-size: 9px;
  text-transform: uppercase;
}

.rate-editor,
.availability-editor {
  display: grid;
  gap: 11px;
  padding: 15px;
}

.availability-editor {
  border-top: 1px solid var(--color-border);
  background: var(--color-surface-subtle);
}

.editor-heading strong {
  font-size: 12px;
}

.rate-approval-state,
.availability-stamp {
  color: var(--color-text-muted);
  font-size: 9px;
  text-align: right;
  text-transform: capitalize;
}

.rate-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.rate-form-grid > :first-child {
  grid-column: 1 / -1;
}

.availability-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.rate-editor :deep(.input-label),
.availability-editor :deep(.input-label) {
  color: var(--color-text-muted);
  font-size: 10px;
}

.rate-editor :deep(.input-control),
.availability-editor :deep(.input-control) {
  height: 37px;
  font-size: 11px;
}

.rate-editor :deep(.parkly-button),
.availability-editor :deep(.parkly-button) {
  justify-self: start;
  font-size: 11px;
}

.other-rates {
  display: grid;
  gap: 4px;
  color: var(--color-text-muted);
  font-size: 9px;
}

.other-rates span {
  color: var(--color-text);
}

.inline-error {
  padding: 8px 9px;
  border-radius: 7px;
  color: var(--color-danger);
  background: var(--color-danger-bg);
  font-size: 9px;
  line-height: 1.5;
}

.history-panel {
  padding: 18px;
}

.history-count {
  color: var(--color-text-muted);
  font-size: 10px;
}

.history-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 15px;
  color: var(--color-text-muted);
  font-size: 11px;
}

.history-pagination :deep(.parkly-button) {
  min-width: 76px;
}

.history-table-wrap {
  overflow-x: auto;
}

.history-table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  text-align: left;
}

.history-table th {
  padding: 11px 12px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-subtle);
  font-size: 9px;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.history-table td {
  padding: 12px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: 10px;
}

.history-table tbody tr:last-child td {
  border-bottom: 0;
}

.history-arrow {
  margin: 0 8px;
  color: var(--color-primary);
}

.history-empty {
  padding: 24px 12px;
  color: var(--color-text-muted);
  font-size: 11px;
  text-align: center;
}

.empty-panel,
.loading-panel {
  display: grid;
  min-height: 280px;
  justify-items: center;
  align-content: center;
  padding: 25px;
  text-align: center;
}

.empty-panel.compact {
  min-height: 150px;
  box-shadow: none;
}

.empty-icon {
  margin-bottom: 10px;
}

.empty-icon .parkly-sprite-icon {
  width: 19px;
}

.empty-panel h3 {
  margin: 0;
  font-size: 14px;
}

.empty-panel p,
.loading-panel p {
  max-width: 350px;
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.text-link .parkly-sprite-icon {
  width: 14px;
}

.loading-spinner {
  width: 25px;
  height: 25px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin .7s linear infinite;
}

.notice-banner {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 13px;
  border: 1px solid rgba(34, 197, 94, .25);
  border-radius: 10px;
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 8%, var(--color-surface));
  font-size: 12px;
}

.notice-banner button {
  margin-left: auto;
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.notice-banner.is-error {
  justify-content: space-between;
  border-color: rgba(220, 38, 38, .25);
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 620px) {
  .vehicle-management-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 620px) {
  .page-heading-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .facility-picker {
    width: 100%;
    min-width: 0;
  }

  .section-title {
    align-items: flex-start;
    flex-direction: column;
  }

  .section-title > p {
    text-align: left;
  }

  .selected-facility-banner {
    align-items: flex-start;
  }

  .preview-data-banner {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }

  .facility-status {
    max-width: 120px;
    text-align: center;
  }

  .vehicle-management-section,
  .history-panel {
    padding: 14px;
  }
}

@media (max-width: 400px) {
  .rate-form-grid,
  .availability-form-grid {
    grid-template-columns: 1fr;
  }

  .rate-form-grid > :first-child {
    grid-column: auto;
  }
}
</style>
