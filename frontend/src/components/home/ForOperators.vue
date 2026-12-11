<script setup>
/**
 * ForOperators Component — Interactive Visual Storytelling & Live Operator Console
 *
 * Explains "Manage your garage" through:
 * 1. Interactive 4-step visual storytelling (no step forced/pre-selected; hover or click to explore).
 * 2. Live 24-bay visual parking lot grid that animates as slots change.
 * 3. Real updated platform metrics synced from /api/v1/facilities (or dhakaFacilities fallback).
 */
import { ref, computed, onMounted } from 'vue'
import SectionHeader from '../common/SectionHeader.vue'
import { dhakaFacilities, dhakaThanaOptions } from '../../data/dhakaFacilities'

const activeStep = ref(null) // Nothing pre-selected on load
const facilitiesList = ref([...dhakaFacilities])
const selectedHubId = ref('') // Nothing pre-selected on load

const availableSlots = ref(14)
const totalSlots = ref(24)
const occupiedSlots = computed(() => Math.max(0, totalSlots.value - availableSlots.value))

const activePassStage = ref(0)
const passStages = ['Confirmed', 'In Progress', 'Completed']

const selectedHub = computed(() => {
  if (!selectedHubId.value) return null
  return facilitiesList.value.find((f) => String(f.id) === String(selectedHubId.value)) || null
})

function onHubChange() {
  if (!selectedHub.value) {
    totalSlots.value = 24
    availableSlots.value = 14
    return
  }
  const avail = selectedHub.value.availabilities?.[0]
  if (avail) {
    const cap = Math.min(24, Math.max(8, Number(avail.total_slots) || 24))
    const open = Math.min(cap, Math.max(0, Number(avail.available_slots) || 0))
    totalSlots.value = cap
    availableSlots.value = open
  }
}

function adjustSlots(delta) {
  const newVal = availableSlots.value + delta
  if (newVal >= 0 && newVal <= totalSlots.value) {
    availableSlots.value = newVal
  }
}

function cyclePassStage() {
  activePassStage.value = (activePassStage.value + 1) % passStages.length
}

const steps = [
  {
    num: '01',
    title: 'List Your Space',
    short: 'Register your garage in Dhaka with verified GPS coordinates & photos.',
    visualHint: 'Active across ' + dhakaThanaOptions.length + ' Dhaka zones',
  },
  {
    num: '02',
    title: 'Update Slots in 2 Clicks',
    short: 'Adjust open bays from any phone or desktop — no expensive gate sensors needed.',
    visualHint: 'Tap +1 / -1 on the live bay grid →',
  },
  {
    num: '03',
    title: 'Transparent Vehicle Rates',
    short: 'Set hourly rates per vehicle class (Car, SUV, Motorbike). Server calculates every fee.',
    visualHint: 'Zero hidden charges',
  },
  {
    num: '04',
    title: 'Manage Reservations',
    short: 'Verify Booking ID at entry and track Confirmed → In Progress → Completed.',
    visualHint: 'Tap status pill in console →',
  },
]

onMounted(async () => {
  try {
    const res = await fetch('/api/v1/facilities', { headers: { Accept: 'application/json' } })
    if (res.ok) {
      const json = await res.json()
      const data = json.data || []
      if (Array.isArray(data) && data.length > 0) {
        facilitiesList.value = data
      }
    }
  } catch {
    // Graceful fallback to dhakaFacilities
  }
})
</script>

<template>
  <section id="operators" class="for-operators-section">
    <div class="operators-container">
      <div class="operators-grid">
        <!-- LEFT: Visual Storytelling Steps -->
        <div class="operators-content">
          <SectionHeader
            eyebrow="Commercial Garages & Facility Owners"
            title="Manage your garage"
            subtitle="See how garage owners manage slots, rates, and gate passes in real time — without expensive hardware."
            :centered="false"
          />

          <div class="operator-features-list">
            <button
              v-for="(step, idx) in steps"
              :key="step.num"
              type="button"
              class="op-feature-item"
              :class="{ 'is-highlighted': activeStep === idx }"
              @mouseenter="activeStep = idx"
              @mouseleave="activeStep = null"
              @click="activeStep = activeStep === idx ? null : idx"
            >
              <span class="op-num">{{ step.num }}</span>
              <div class="op-text-col">
                <div class="op-title-row">
                  <strong>{{ step.title }}</strong>
                  <span class="op-hint-chip">{{ step.visualHint }}</span>
                </div>
                <p>{{ step.short }}</p>
              </div>
            </button>
          </div>

          <div class="operator-actions">
            <router-link to="/operators/enquiry" class="op-btn-primary">
              List Your Parking Facility
            </router-link>
            <router-link to="/login" class="op-btn-secondary">
              Admin & Operator Login
            </router-link>
          </div>
        </div>

        <!-- RIGHT: Interactive Visual Console -->
        <div class="operator-mock-wrapper">
          <div class="dashboard-mock-card">
            <div class="mock-header">
              <div class="mock-brand">
                <span class="mock-dot"></span>
                <strong>Parkly Operator Console</strong>
              </div>
              <span class="mock-badge">{{ facilitiesList.length }} Dhaka Hubs</span>
            </div>

            <!-- Hub Selector (Nothing pre-selected by default) -->
            <div class="mock-hub-banner">
              <label for="op-hub-select" class="hub-label">Preview Any Registered Dhaka Garage</label>
              <select
                id="op-hub-select"
                v-model="selectedHubId"
                class="hub-select-input"
                @change="onHubChange"
              >
                <option value="">-- Select a Dhaka garage to simulate --</option>
                <option v-for="fac in facilitiesList.slice(0, 15)" :key="fac.id" :value="fac.id">
                  {{ fac.name }}
                </option>
              </select>
            </div>

            <!-- 2D Motion Garage & Gate Animation Scene (Theme-Aware) -->
            <div class="motion-garage-stage" :class="{ 'is-pulsing': activeStep === 1 || activeStep === 3 }" aria-label="2D animated garage workflow">
              <svg viewBox="0 0 420 190" class="garage-2d-svg" xmlns="http://www.w3.org/2000/svg">
                <!-- Theme-Aware Blueprint Floor & Road -->
                <rect x="0" y="0" width="420" height="190" rx="12" class="svg-stage-bg" />
                <rect x="10" y="10" width="400" height="110" rx="8" class="svg-floor-card" />
                <!-- Entry Lane -->
                <rect x="10" y="130" width="400" height="48" rx="6" class="svg-lane-bg" />
                <line x1="24" y1="154" x2="396" y2="154" class="svg-lane-dash" stroke-width="2" stroke-dasharray="10 8" />

                <!-- 6 Visual 2D Parking Bays -->
                <g v-for="bayIdx in 6" :key="bayIdx">
                  <rect
                    :x="24 + (bayIdx - 1) * 63"
                    y="20"
                    width="52"
                    height="86"
                    rx="6"
                    :class="bayIdx <= Math.min(6, Math.round((availableSlots / totalSlots) * 6)) ? 'svg-bay-open' : 'svg-bay-occupied'"
                    stroke-width="1.5"
                  />
                  <!-- Open Bay "P" Badge -->
                  <text
                    v-if="bayIdx <= Math.min(6, Math.round((availableSlots / totalSlots) * 6))"
                    :x="50 + (bayIdx - 1) * 63"
                    y="68"
                    text-anchor="middle"
                    class="svg-bay-p"
                    font-size="16"
                    font-weight="700"
                  >P</text>
                  <!-- Occupied Bay 2D Top-Down Car -->
                  <g v-else :transform="`translate(${33 + (bayIdx - 1) * 63}, 32)`">
                    <rect x="0" y="0" width="34" height="62" rx="8" class="svg-parked-car" />
                    <rect x="4" y="10" width="26" height="16" rx="4" class="svg-car-glass" />
                    <rect x="4" y="38" width="26" height="12" rx="3" class="svg-car-glass" />
                  </g>
                </g>

                <!-- Gate Barrier Arm (Animated Lift) -->
                <g transform="translate(135, 132)">
                  <rect x="-8" y="-4" width="14" height="14" rx="3" fill="#0F766E" />
                  <line x1="0" y1="3" x2="0" y2="38" stroke="#F59E0B" stroke-width="4" stroke-linecap="round" class="gate-arm-2d" />
                </g>

                <!-- Animated 2D Driving Car Entering Garage -->
                <g class="moving-car-2d">
                  <rect x="0" y="0" width="46" height="24" rx="7" fill="#0F766E" />
                  <rect x="10" y="3" width="18" height="18" rx="4" fill="#FFFFFF" opacity="0.75" />
                  <circle cx="44" cy="6" r="2.2" fill="#FDE047" />
                  <circle cx="44" cy="18" r="2.2" fill="#FDE047" />
                </g>

                <!-- Floating Pass Verified Pill -->
                <g class="pass-verified-2d" transform="translate(152, 118)">
                  <rect x="0" y="0" width="112" height="22" rx="11" fill="#0F766E" />
                  <text x="56" y="14.5" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">Pass #PK-2048 ✓</text>
                </g>
              </svg>
            </div>

            <!-- Compact 24-Bay Status Summary -->
            <div class="visual-lot-box" :class="{ 'is-pulsing': activeStep === 1 }">
              <div class="lot-legend">
                <span class="legend-item"><i class="dot-open"></i> Open ({{ availableSlots }})</span>
                <span class="legend-item"><i class="dot-occupied"></i> Occupied ({{ occupiedSlots }})</span>
              </div>
            </div>

            <!-- Quick Slot Control -->
            <div class="slot-quick-control">
              <span class="control-label">2-Click Slot Update</span>
              <div class="control-buttons">
                <button
                  type="button"
                  class="ctrl-btn"
                  aria-label="Decrease available slots"
                  :disabled="availableSlots <= 0"
                  @click="adjustSlots(-1)"
                >
                  -1 Slot
                </button>
                <button
                  type="button"
                  class="ctrl-btn ctrl-plus"
                  aria-label="Increase available slots"
                  :disabled="availableSlots >= totalSlots"
                  @click="adjustSlots(1)"
                >
                  +1 Slot
                </button>
              </div>
            </div>

            <!-- Animated Reservation Lifecycle Stepper -->
            <div class="lifecycle-card" :class="{ 'is-pulsing': activeStep === 3 }">
              <div class="lifecycle-top">
                <span class="lifecycle-label">Gate Pass #PK-2048</span>
                <button type="button" class="lifecycle-next-btn" @click="cyclePassStage">
                  Advance Status →
                </button>
              </div>
              <div class="lifecycle-steps">
                <div
                  v-for="(stage, sIdx) in passStages"
                  :key="stage"
                  class="lc-step"
                  :class="{ 'is-active': sIdx === activePassStage, 'is-done': sIdx < activePassStage }"
                >
                  <span class="lc-dot"></span>
                  <span>{{ stage }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.for-operators-section {
  padding: 110px 24px;
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border);
  scroll-margin-top: var(--nav-h, 72px);
}

.operators-container {
  max-width: 1200px;
  margin: 0 auto;
}

.operators-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 56px;
  align-items: center;
}

.operators-content {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.operator-features-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.op-feature-item {
  width: 100%;
  text-align: left;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.op-feature-item:hover,
.op-feature-item.is-highlighted {
  border-color: var(--color-primary);
  transform: translateX(4px);
}

.op-num {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-primary);
  background: rgba(15, 118, 110, 0.1);
  border-radius: 999px;
  padding: 3px 9px;
  flex-shrink: 0;
  margin-top: 2px;
}

.op-text-col {
  flex: 1;
}

.op-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.op-feature-item strong {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--color-text);
}

.op-hint-chip {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--color-primary);
}

.op-feature-item p {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  margin: 4px 0 0;
  line-height: 1.5;
}

.operator-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.op-btn-primary {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  border-radius: var(--radius-pill, 999px);
  background-color: var(--color-primary);
  color: var(--color-primary-contrast, #FFF);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  transition: opacity var(--transition-fast);
}

.op-btn-primary:hover {
  opacity: 0.9;
}

.op-btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  border-radius: var(--radius-pill, 999px);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  transition: border-color var(--transition-fast);
}

.op-btn-secondary:hover {
  border-color: var(--color-text);
}

/* Dashboard Console */
.dashboard-mock-card {
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: var(--card-shadow);
}

.mock-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.mock-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 0.875rem;
  color: var(--color-text);
}

.mock-brand strong {
  min-width: 0;
  overflow-wrap: anywhere;
}

.mock-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #16A34A;
  animation: pulse-green 2s infinite;
}

@keyframes pulse-green {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(1.25); }
}

.mock-badge {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--color-primary);
  background: rgba(15, 118, 110, 0.1);
  padding: 3px 10px;
  border-radius: 999px;
}

.mock-hub-banner {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg, 12px);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hub-label {
  font-size: 0.6875rem;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--color-text-muted);
}

.hub-select-input {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text);
  font-size: 0.8125rem;
  font-weight: 600;
}

/* 2D Motion Garage Stage (Theme-Aware) */
.motion-garage-stage {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
}

.svg-stage-bg {
  fill: var(--color-bg);
}

.svg-floor-card,
.svg-lane-bg {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 1.5;
}

.svg-lane-dash {
  stroke: var(--color-border);
}

.svg-bay-open {
  fill: rgba(15, 118, 110, 0.08);
  stroke: var(--color-primary, #0F766E);
}

.svg-bay-occupied {
  fill: var(--color-bg);
  stroke: var(--color-border);
}

.svg-bay-p {
  fill: var(--color-primary, #0F766E);
}

.svg-parked-car {
  fill: var(--color-text-muted);
  opacity: 0.45;
}

.svg-car-glass {
  fill: var(--color-surface);
  opacity: 0.75;
}

.garage-2d-svg {
  width: 100%;
  height: auto;
  display: block;
}

.moving-car-2d {
  animation: car-enter-2d 5.5s infinite ease-in-out;
}

@keyframes car-enter-2d {
  0% { transform: translate(16px, 142px); opacity: 0; }
  12% { transform: translate(55px, 142px); opacity: 1; }
  38% { transform: translate(86px, 142px); opacity: 1; }
  55% { transform: translate(190px, 142px); opacity: 1; }
  80% { transform: translate(310px, 142px); opacity: 1; }
  95%, 100% { transform: translate(355px, 142px); opacity: 0; }
}

.gate-arm-2d {
  transform-origin: 0px 3px;
  animation: gate-lift-2d 5.5s infinite ease-in-out;
}

@keyframes gate-lift-2d {
  0%, 30% { transform: rotate(0deg); }
  42%, 75% { transform: rotate(-82deg); }
  90%, 100% { transform: rotate(0deg); }
}

.pass-verified-2d {
  animation: pass-pop-2d 5.5s infinite ease-in-out;
}

@keyframes pass-pop-2d {
  0%, 20% { opacity: 0; transform: translate(152px, 124px) scale(0.9); }
  32%, 65% { opacity: 1; transform: translate(152px, 114px) scale(1); }
  78%, 100% { opacity: 0; transform: translate(152px, 110px) scale(0.95); }
}

/* Visual 24-Bay Parking Lot Grid */
.visual-lot-box {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 14px;
  transition: border-color var(--transition-fast);
}

.visual-lot-box.is-pulsing,
.lifecycle-card.is-pulsing {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
}

.lot-legend {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: 10px;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dot-open,
.dot-occupied {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  display: inline-block;
}

.dot-open {
  background-color: #16A34A;
}

.dot-occupied {
  background-color: var(--color-border);
}

.bays-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 6px;
}

.bay-cell {
  height: 26px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.65rem;
  font-weight: 700;
  transition: all 0.25s ease;
}

.bay-cell.is-open {
  background-color: rgba(22, 163, 74, 0.14);
  color: #15803D;
  border: 1px solid rgba(22, 163, 74, 0.45);
}

.bay-cell.is-occupied {
  background-color: var(--color-bg);
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
  opacity: 0.65;
}

.slot-quick-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg, 12px);
}

.control-label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-text);
}

.control-buttons {
  display: flex;
  gap: 8px;
}

.ctrl-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-text);
  cursor: pointer;
}

.ctrl-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.ctrl-plus {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: #FFF;
}

/* Lifecycle Stepper */
.lifecycle-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lifecycle-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.lifecycle-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-text);
}

.lifecycle-next-btn {
  border: none;
  background: transparent;
  color: var(--color-primary);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.lifecycle-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.lc-step {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  color: var(--color-text-muted);
  transition: all 0.2s ease;
}

.lc-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--color-border);
}

.lc-step.is-active {
  border-color: var(--color-primary);
  background-color: rgba(15, 118, 110, 0.1);
  color: var(--color-primary);
}

.lc-step.is-active .lc-dot {
  background-color: var(--color-primary);
}

.lc-step.is-done {
  color: #16A34A;
  border-color: rgba(22, 163, 74, 0.35);
}

.lc-step.is-done .lc-dot {
  background-color: #16A34A;
}

@media (max-width: 900px) {
  .operators-grid {
    grid-template-columns: 1fr;
    gap: 40px;
  }
}

@media (max-width: 480px) {
  .dashboard-mock-card {
    padding: 16px;
  }

  .mock-header {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .mock-badge {
    margin-left: 16px;
  }

  .lifecycle-steps {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
  }

  .lc-step {
    gap: 4px;
    padding-inline: 5px;
    font-size: 0.65rem;
    overflow-wrap: anywhere;
  }
}
</style>
