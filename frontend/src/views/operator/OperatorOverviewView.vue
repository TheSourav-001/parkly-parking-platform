<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '../../components/common/AppButton.vue'
import Icon from '../../components/icons/Icon.vue'
import { operatorService } from '../../services/operatorService'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const isPreview = operatorService.isPreviewMode()
const isLoading = ref(true)
const errorMessage = ref('')
const overview = ref(null)
const recentBookings = ref([])
const facilities = ref([])

const bdtRevenueText = computed(() => {
  const rows = overview.value?.verified_payments || []
  const bdtRow = rows.find(row => String(row.currency || 'BDT').toUpperCase() === 'BDT')
  if (bdtRow) {
    const amount = Number(bdtRow.amount) || 0
    return `৳${amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
  }
  if (rows.length) {
    const first = rows[0]
    const amount = Number(first.amount) || 0
    return `${first.currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
  }
  return '৳0'
})

const aggregateOccupancy = computed(() => {
  const totals = capacitySummary.value.reduce((acc, item) => {
    acc.total += Number(item.total) || 0
    acc.available += Number(item.available) || 0
    return acc
  }, { total: 0, available: 0 })
  const occupied = Math.max(0, totals.total - totals.available)
  const pct = totals.total > 0 ? Math.round((occupied / totals.total) * 100) : 0
  return { ...totals, occupied, pct }
})

const metrics = computed(() => {
  const data = overview.value
  if (!data) return []
  return [
    { group: 'Facilities', label: 'Active / total facilities', display: `${data.facilities?.active ?? 0} / ${data.facilities?.total ?? 0}`, icon: 'building', tone: 'teal' },
    { group: 'Occupancy', label: `Live occupancy (${aggregateOccupancy.value.available} free)`, display: aggregateOccupancy.value.total > 0 ? `${aggregateOccupancy.value.pct}%` : '—', icon: 'car', tone: 'green' },
    { group: 'Bookings', label: 'Active on-site bookings', display: (data.bookings?.current ?? 0).toLocaleString(), icon: 'clock', tone: 'amber' },
    { group: 'Bookings', label: 'Total reservations', display: (data.bookings?.total ?? 0).toLocaleString(), icon: 'calendar', tone: 'blue' },
    { group: 'Bookings', label: 'Completed stays', display: (data.bookings?.completed ?? 0).toLocaleString(), icon: 'clock-check', tone: 'green' },
    { group: 'Revenue', label: 'Verified collections', display: bdtRevenueText.value, icon: 'wallet', tone: 'teal' },
  ]
})

const operationalAlerts = computed(() => {
  const alerts = []
  for (const facility of capacitySummary.value) {
    if (!facility.is_active) {
      alerts.push({
        id: `inactive-${facility.id}`,
        tone: 'amber',
        title: `${facility.name} is inactive`,
        detail: 'Hidden from public driver search until re-activated.',
        to: '/operator/facilities',
        action: 'Manage facility',
      })
    }
    if (!facility.total) {
      alerts.push({
        id: `noslots-${facility.id}`,
        tone: 'amber',
        title: `${facility.name} has no slot capacity configured`,
        detail: 'Set vehicle capacities and rates so drivers can book.',
        to: '/operator/availability',
        action: 'Configure slots',
      })
    } else if (facility.available <= Math.max(2, Math.floor(facility.total * 0.12))) {
      alerts.push({
        id: `low-${facility.id}`,
        tone: 'red',
        title: `Low availability at ${facility.name}`,
        detail: `Only ${facility.available} of ${facility.total} spaces remaining.`,
        to: '/operator/occupancy',
        action: 'Live occupancy',
      })
    }
    if (Array.isArray(facility.rates) && facility.rates.length === 0) {
      alerts.push({
        id: `norates-${facility.id}`,
        tone: 'amber',
        title: `Missing vehicle pricing at ${facility.name}`,
        detail: 'Configure hourly/daily rates per supported vehicle category.',
        to: '/operator/availability',
        action: 'Set pricing',
      })
    }
  }
  return alerts.slice(0, 4)
})

const capacitySummary = computed(() => facilities.value.map((facility) => {
  const totals = (facility.availability || []).reduce((result, row) => {
    result.total += Number(row.total_slots) || 0
    result.available += Number(row.available_slots) || 0
    return result
  }, { total: 0, available: 0 })

  return {
    ...facility,
    ...totals,
    fill: totals.total ? Math.max(0, Math.min(100, ((totals.total - totals.available) / totals.total) * 100)) : 0,
  }
}))

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function errorText(error, fallback) {
  return error.response?.data?.message || fallback
}

async function loadOverview() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const [summary, bookingResponse, facilityResponse] = await Promise.all([
      operatorService.getOverview(),
      operatorService.getBookings({ per_page: 5 }),
      operatorService.getFacilities({ per_page: 100 }),
    ])
    overview.value = summary
    recentBookings.value = bookingResponse.data || []
    facilities.value = facilityResponse.data || []
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load your operator overview.')
  } finally {
    isLoading.value = false
  }
}

onMounted(loadOverview)
</script>

<template>
  <section class="operator-overview">
    <div class="page-intro">
      <div>
        <p class="eyebrow">YOUR BUSINESS AT A GLANCE</p>
        <h2>Welcome back, {{ isPreview ? 'Sample Operator' : authStore.userName || 'operator' }}</h2>
        <p class="muted-copy">Here’s what’s happening across your parking facilities.</p>
      </div>
      <AppButton variant="primary" size="md" @click="$router.push('/operator/facilities?new=1')">
        <Icon name="plus" />
        Add facility
      </AppButton>
    </div>

    <div v-if="errorMessage" class="state-alert error" role="alert">
      <span>{{ errorMessage }}</span>
      <button type="button" @click="loadOverview">Try again</button>
    </div>

    <div v-if="isLoading" class="overview-skeleton" aria-label="Loading operator overview">
      <div v-for="item in 6" :key="item" class="skeleton-card" />
      <div class="skeleton-panel" />
    </div>

    <template v-else-if="overview">
      <div class="metric-grid">
        <article v-for="metric in metrics" :key="metric.label" class="metric-card">
          <div class="metric-card-top">
            <span class="metric-icon" :class="`tone-${metric.tone}`"><Icon :name="metric.icon" /></span>
            <span class="metric-caption">{{ metric.group }}</span>
          </div>
          <strong class="metric-value">{{ metric.display }}</strong>
          <span class="metric-label">{{ metric.label }}</span>
        </article>
      </div>

      <section v-if="operationalAlerts.length" class="surface-panel alerts-panel" aria-label="Operational attention">
        <div class="panel-heading">
          <div>
            <p class="eyebrow">OPERATIONAL ATTENTION</p>
            <h3>Actionable facility checks</h3>
          </div>
          <span class="alert-count-pill">{{ operationalAlerts.length }} active</span>
        </div>
        <div class="alerts-grid">
          <article v-for="alert in operationalAlerts" :key="alert.id" class="ops-alert-item" :class="`is-${alert.tone}`">
            <span class="ops-alert-icon"><Icon name="alert" /></span>
            <div class="ops-alert-copy">
              <strong>{{ alert.title }}</strong>
              <p>{{ alert.detail }}</p>
            </div>
            <RouterLink :to="alert.to" class="text-link">
              {{ alert.action }} <Icon name="arrow" />
            </RouterLink>
          </article>
        </div>
      </section>

      <div class="overview-grid">
        <section class="surface-panel recent-panel">
          <div class="panel-heading">
            <div>
              <p class="eyebrow">LATEST ACTIVITY</p>
              <h3>Recent bookings</h3>
            </div>
            <RouterLink to="/operator/bookings" class="text-link">View bookings <Icon name="arrow" /></RouterLink>
          </div>

          <div v-if="recentBookings.length" class="recent-booking-list">
            <article v-for="booking in recentBookings" :key="booking.id" class="recent-booking">
              <span class="booking-symbol"><Icon name="calendar" /></span>
              <div class="recent-booking-main">
                <strong>{{ booking.booking_reference }}</strong>
                <span>{{ booking.facility?.name || 'Facility' }} · {{ booking.vehicle_type?.name || 'Vehicle' }}</span>
              </div>
              <div class="recent-booking-meta">
                <span class="status-pill" :class="`status-${booking.booking_status}`">
                  {{ booking.booking_status.replaceAll('_', ' ') }}
                </span>
                <time>{{ formatDate(booking.planned_start_at) }}</time>
              </div>
            </article>
          </div>
          <div v-else class="empty-state compact-empty">
            <span class="empty-icon"><Icon name="calendar" /></span>
            <strong>No bookings yet</strong>
            <p>Bookings for your facilities will appear here.</p>
          </div>
        </section>

        <section class="surface-panel capacity-panel">
          <div class="panel-heading">
            <div>
              <p class="eyebrow">REPORTED AVAILABILITY</p>
              <h3>Facility performance</h3>
            </div>
            <RouterLink to="/operator/availability" class="panel-icon-link" aria-label="Manage pricing and availability">
              <Icon name="arrow" />
            </RouterLink>
          </div>

          <div v-if="capacitySummary.length" class="capacity-list">
            <article v-for="facility in capacitySummary.slice(0, 5)" :key="facility.id" class="capacity-item">
              <div class="capacity-item-top">
                <strong>{{ facility.name }}</strong>
                <span>{{ facility.available }} / {{ facility.total }} available</span>
              </div>
              <div class="capacity-track" role="img" :aria-label="`${facility.total - facility.available} occupied of ${facility.total} reported spaces`">
                <span :style="{ width: `${facility.fill}%` }" />
              </div>
            </article>
            <p class="capacity-footnote">Capacity is based on the availability data currently reported for facilities shown.</p>
          </div>
          <div v-else class="empty-state compact-empty">
            <span class="empty-icon"><Icon name="building" /></span>
            <strong>No facility capacity data</strong>
            <p>Add a facility and report its vehicle capacity to see it here.</p>
            <RouterLink to="/operator/availability" class="text-link">Manage availability <Icon name="arrow" /></RouterLink>
          </div>
        </section>
      </div>

      <section v-if="overview.verified_payments?.length" class="collection-panel">
        <div>
          <p class="eyebrow">PAYMENT RECORDS</p>
          <h3>Verified collections</h3>
          <p class="muted-copy">Recorded verified payments, grouped by currency.</p>
        </div>
        <div class="collection-values">
          <div v-for="payment in overview.verified_payments" :key="payment.currency" class="collection-value">
            <span>{{ payment.currency }}</span>
            <strong>{{ Number(payment.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</strong>
          </div>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.operator-overview {
  display: grid;
  gap: 25px;
}

.page-intro,
.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.page-intro {
  flex-wrap: wrap;
  padding: 26px 28px;
  border-radius: 20px;
  color: #fff;
  background:
    radial-gradient(520px 220px at 95% 0, rgba(44, 199, 159, .28), transparent 65%),
    linear-gradient(135deg, #0A4D42, #063B33);
  box-shadow: 0 18px 40px rgba(6, 59, 51, .22);
}

.page-intro .eyebrow { color: #7BE8C4; }
.page-intro .muted-copy { color: rgba(255, 255, 255, .78); }
.page-intro :deep(.parkly-button) {
  min-height: 44px;
  color: #063B33;
  background: #fff;
  border-color: #fff;
}

.page-intro h2 {
  margin: 0;
  color: #fff;
  font-size: clamp(24px, 3vw, 32px);
  letter-spacing: -.03em;
}

.eyebrow {
  margin: 0 0 8px;
  color: var(--color-primary);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .13em;
}

.muted-copy {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 13px;
  line-height: 1.55;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.metric-card,
.surface-panel,
.collection-panel {
  border: 1px solid var(--color-border);
  border-radius: 15px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.metric-card {
  display: grid;
  gap: 8px;
  padding: 18px;
  border-radius: 8px;
  border-block-start: 2px solid var(--card-rule);
  font-variant-numeric: tabular-nums;
}

.metric-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.metric-icon,
.booking-symbol,
.empty-icon {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 11px;
}

.metric-icon .parkly-sprite-icon {
  width: 19px;
  height: 19px;
}

.tone-teal { color: var(--color-primary); background: var(--color-primary-light); }
.tone-green { color: var(--color-success); background: color-mix(in srgb, var(--color-success) 12%, transparent); }
.tone-blue {
  color: color-mix(in srgb, #2563eb 78%, var(--color-text));
  background: color-mix(in srgb, #3b82f6 13%, transparent);
}
.tone-amber { color: color-mix(in srgb, #b45309 82%, var(--color-text)); background: rgba(245, 158, 11, .13); }

.metric-caption {
  padding: 3px 9px;
  border-radius: 999px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 11px;
  font-weight: 600;
}

.metric-value {
  margin-top: 6px;
  font-size: 30px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -.03em;
}

.metric-label {
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 600;
}

.overview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(290px, .9fr);
  gap: 16px;
}

.alerts-panel {
  border-color: color-mix(in srgb, #f59e0b 28%, var(--color-border));
}

.alert-count-pill {
  padding: 4px 10px;
  border-radius: 999px;
  color: color-mix(in srgb, #b45309 85%, var(--color-text));
  background: rgba(245, 158, 11, .14);
  font-size: 11px;
  font-weight: 700;
}

.alerts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 11px;
}

.ops-alert-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-surface-subtle);
}

.ops-alert-item.is-red {
  border-color: rgba(220, 38, 38, .25);
  background: color-mix(in srgb, #dc2626 6%, var(--color-surface));
}

.ops-alert-icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 10px;
  color: color-mix(in srgb, #b45309 85%, var(--color-text));
  background: rgba(245, 158, 11, .15);
}

.ops-alert-item.is-red .ops-alert-icon {
  color: var(--color-danger);
  background: rgba(220, 38, 38, .12);
}

.ops-alert-icon .parkly-sprite-icon {
  width: 17px;
  height: 17px;
}

.ops-alert-copy {
  flex: 1;
  min-width: 0;
}

.ops-alert-copy strong {
  display: block;
  font-size: 12.5px;
}

.ops-alert-copy p {
  margin: 3px 0 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.45;
}

.surface-panel {
  min-width: 0;
  padding: 20px;
}

.panel-heading {
  margin-bottom: 15px;
}

.panel-heading h3,
.collection-panel h3 {
  margin: 0;
  font-size: 16px;
  letter-spacing: -.02em;
}

.panel-heading .eyebrow {
  margin-bottom: 5px;
}

.text-link,
.panel-icon-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
  text-decoration: none;
}

.text-link .parkly-sprite-icon {
  width: 14px;
}

.panel-icon-link {
  display: grid;
  width: 31px;
  height: 31px;
  place-items: center;
  border-radius: 9px;
  background: var(--color-surface-subtle);
}

.panel-icon-link .parkly-sprite-icon {
  width: 15px;
}

.recent-booking-list {
  display: grid;
}

.recent-booking {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 13px 0;
  border-top: 1px solid var(--color-border);
}

.booking-symbol {
  flex: 0 0 36px;
  width: 36px;
  height: 36px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.booking-symbol .parkly-sprite-icon {
  width: 17px;
}

.recent-booking-main,
.recent-booking-meta {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.recent-booking-main {
  flex: 1;
}

.recent-booking-main strong {
  font-size: 13px;
}

.recent-booking-main span,
.recent-booking-meta time {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-booking-meta {
  justify-items: end;
}

.status-pill {
  padding: 4px 8px;
  border-radius: 99px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 10px;
  font-weight: 700;
  text-transform: capitalize;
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

.capacity-list {
  display: grid;
  gap: 17px;
}

.capacity-item-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.capacity-item-top strong {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.capacity-item-top span {
  flex: 0 0 auto;
  color: var(--color-text-muted);
  font-size: 11px;
}

.capacity-track {
  height: 7px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--color-surface-subtle);
}

.capacity-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--color-primary), #34d399);
}

.capacity-footnote {
  margin: 0;
  color: var(--color-text-subtle);
  font-size: 11px;
  line-height: 1.5;
}

.empty-state {
  display: grid;
  justify-items: center;
  text-align: center;
}

.compact-empty {
  min-height: 215px;
  align-content: center;
  padding: 22px;
}

.empty-icon {
  margin-bottom: 9px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.empty-icon .parkly-sprite-icon {
  width: 18px;
}

.compact-empty strong {
  font-size: 12px;
}

.compact-empty p {
  max-width: 260px;
  margin: 6px 0 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.55;
}

.compact-empty .text-link {
  margin-top: 12px;
}

.collection-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 22px;
  padding: 19px 21px;
}

.collection-values {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.collection-value {
  display: grid;
  gap: 5px;
  min-width: 125px;
  padding: 12px 14px;
  border-radius: 11px;
  background: var(--color-surface-subtle);
}

.collection-value span {
  color: var(--color-text-muted);
  font-size: 10px;
}

.collection-value strong {
  font-size: 16px;
}

.state-alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 15px;
  border: 1px solid rgba(220, 38, 38, .25);
  border-radius: 10px;
  color: var(--color-danger);
  background: var(--color-danger-bg);
  font-size: 12px;
}

.state-alert button {
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.overview-skeleton {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.skeleton-card,
.skeleton-panel {
  min-height: 130px;
  border-radius: 15px;
  background: linear-gradient(90deg, var(--color-surface-subtle), var(--color-surface), var(--color-surface-subtle));
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.4s linear infinite;
}

.skeleton-panel {
  grid-column: 1 / -1;
  min-height: 280px;
}

@keyframes skeleton-shimmer {
  to { background-position: -200% 0; }
}

@media (max-width: 1050px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .overview-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .page-intro {
    align-items: flex-start;
  }

  .page-intro :deep(.parkly-button) {
    padding-inline: 12px;
    font-size: 11px;
  }

  .metric-card {
    padding: 14px;
  }

  .metric-value {
    font-size: 24px;
  }

  .surface-panel {
    padding: 15px;
  }

  .recent-booking {
    align-items: flex-start;
  }

  .recent-booking-meta time {
    display: none;
  }

  .collection-panel {
    align-items: flex-start;
    flex-direction: column;
  }

  .collection-values {
    width: 100%;
  }

  .collection-value {
    flex: 1;
  }

  .overview-skeleton {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
