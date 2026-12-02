<script setup>
/**
 * PrivacyAndSafety Component — NotchedCard Policy Grid
 *
 * - Keeps all original text, copy, and section heading.
 * - Uses NotchedCard with theme-aware --surface notch matching.
 * - Stats note: `totalHubs` and `totalZones` come from `dhakaFacilities` / `dhakaThanaOptions`;
 *   "14 / 24 Attendant Synced" on the 4th card is a static illustrative example.
 */
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import SectionHeader from '../common/SectionHeader.vue'
import NotchedCard from '../ui/NotchedCard.vue'
import { dhakaFacilities, dhakaThanaOptions } from '../../data/dhakaFacilities'

gsap.registerPlugin(ScrollTrigger)

const sectionRef = ref(null)
const gpsPermissionState = ref('prompt')
const totalHubs = dhakaFacilities.length
const totalZones = dhakaThanaOptions.length

let ctx = null

onMounted(() => {
  if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        gpsPermissionState.value = status.state
        status.onchange = () => {
          gpsPermissionState.value = status.state
        }
      })
      .catch(() => {
        gpsPermissionState.value = 'prompt'
      })
  }

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!reduced && sectionRef.value) {
    ctx = gsap.context(() => {
      gsap.from('.policy-notched-item', {
        opacity: 0,
        y: 16,
        duration: 0.5,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.value,
          start: 'top 82%',
          once: true,
        },
      })
    }, sectionRef.value)
  }
})

onBeforeUnmount(() => {
  try {
    if (ctx) {
      ctx.revert()
      ctx = null
    }
  } catch (err) {
    console.warn('[PrivacyAndSafety] GSAP cleanup error:', err)
  }
})

const safetyPillars = [
  {
    type: 'gps',
    badge: 'No Auto-Tracking',
    to: '/location-and-data-use',
    title: 'On-Click Location Only',
    desc: 'We never ask for GPS on page load. Location is only checked when you click "Near Me" — manual Dhaka search always works.',
  },
  {
    type: 'security',
    badge: 'SSLCOMMERZ',
    to: '/privacy',
    title: 'Zero Card Storage',
    desc: 'Parkly never stores card numbers or MFS PINs. Payments run through SSLCOMMERZ tokenized checkout.',
  },
  {
    type: 'ai',
    badge: `${totalHubs} Verified Hubs`,
    to: '/ask-parkly',
    title: 'Grounded & Bound AI',
    desc: `Our AI only parses your area, vehicle, and duration, then matches against our ${totalHubs} real Dhaka hubs — it never invents prices.`,
  },
  {
    type: 'transparency',
    badge: 'No Sensor Myths',
    to: '/#faq',
    title: 'Operator-Reported Slots',
    desc: 'We do not fake automated camera/sensor feeds. Slot counts reflect the latest update reported by garage attendants.',
  },
]
</script>

<template>
  <section id="privacy" ref="sectionRef" class="privacy-safety-section">
    <div class="safety-container">
      <SectionHeader
        eyebrow="Privacy & Integrity"
        title="Transparent Policies, Zero Misleading Promises"
        subtitle="See how Parkly protects your location, payments, and data — with honest real-world garage reporting."
      />

      <div class="pillars-grid">
        <div v-for="(p, idx) in safetyPillars" :key="idx" class="policy-notched-item">
          <NotchedCard
            :to="p.to"
            :title="p.title"
            :description="p.desc"
            surface="var(--color-bg)"
          >
            <template #badge>
              <span class="pillar-badge">{{ p.badge }}</span>
            </template>

            <template #meta>
              <span v-if="p.type === 'gps'" class="gps-status-chip">
                GPS: {{ gpsPermissionState === 'granted' ? 'Allowed' : 'Off until clicked' }}
              </span>
              <span v-else-if="p.type === 'ai'" class="gps-status-chip">
                {{ totalZones }} Zones
              </span>
            </template>

            <template #cover>
              <!-- 1. On-Click GPS: Rotating Radar Sweep + Coordinate Reveal -->
              <div v-if="p.type === 'gps'" class="micro-gps">
                <div class="radar-circle">
                  <div class="radar-sweep"></div>
                  <span class="radar-core"></span>
                </div>
                <div class="gps-readout">
                  <span class="readout-label">Status</span>
                  <span class="readout-val">23.79° N · On Click</span>
                </div>
              </div>

              <!-- 2. Zero Card Storage: 3D Perspective Card-to-Token Flip -->
              <div v-else-if="p.type === 'security'" class="micro-vault">
                <div class="vault-flip-card">
                  <div class="vault-face vault-front">
                    <span class="card-chip"></span>
                    <span class="card-mask">•••• 4242</span>
                  </div>
                  <div class="vault-face vault-back">
                    <span class="token-lock">SSLCOMMERZ</span>
                    <span class="token-hash">tok_8f9a2c</span>
                  </div>
                </div>
              </div>

              <!-- 3. Grounded AI: Sequential Entity Extraction Chips -->
              <div v-else-if="p.type === 'ai'" class="micro-ai">
                <div class="ai-prompt-bar">"Mirpur SUV 2h"</div>
                <div class="ai-chips-row">
                  <span class="ai-chip chip-1">Mirpur</span>
                  <span class="ai-chip chip-2">SUV</span>
                  <span class="ai-chip chip-3">2h</span>
                </div>
              </div>

              <!-- 4. Operator-Reported Slots: SVG Circular Occupancy Gauge -->
              <div v-else class="micro-gauge">
                <svg viewBox="0 0 64 64" class="gauge-svg">
                  <circle cx="32" cy="32" r="24" class="gauge-track" />
                  <circle cx="32" cy="32" r="24" class="gauge-fill" />
                </svg>
                <div class="gauge-info">
                  <span class="gauge-num">14 / 24</span>
                  <span class="gauge-sub">Attendant Synced</span>
                </div>
              </div>
            </template>
          </NotchedCard>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.privacy-safety-section {
  padding: 110px 24px;
  background-color: var(--color-bg);
  border-top: 1px solid var(--color-border);
  scroll-margin-top: var(--nav-h, 72px);
}

.safety-container {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 44px;
}

.pillars-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px;
}

.policy-notched-item {
  height: 100%;
}

.pillar-badge {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--color-primary);
  background: rgba(15, 118, 110, 0.1);
  padding: 4px 10px;
  border-radius: 999px;
}

.gps-status-chip {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

/* 1. Radar Sweep */
.micro-gps {
  display: flex;
  align-items: center;
  gap: 14px;
}

.radar-circle {
  position: relative;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 1.5px solid var(--color-border);
  background: radial-gradient(circle, rgba(15, 118, 110, 0.12) 0%, transparent 70%);
  flex-shrink: 0;
  overflow: hidden;
}

.radar-sweep {
  position: absolute;
  inset: 0;
  background: conic-gradient(from 0deg, rgba(15, 118, 110, 0.45) 0deg, transparent 70deg);
  animation: radar-spin 3s linear infinite;
}

.radar-core {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--color-primary);
  transform: translate(-50%, -50%);
}

@keyframes radar-spin {
  to { transform: rotate(360deg); }
}

.gps-readout {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.readout-label {
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.readout-val {
  font-family: ui-monospace, "JetBrains Mono", monospace;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text);
}

/* 2. 3D Perspective Card Flip */
.micro-vault {
  width: 100%;
  perspective: 600px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vault-flip-card {
  position: relative;
  width: 164px;
  height: 62px;
  transform-style: preserve-3d;
  animation: vault-flip 5s infinite ease-in-out;
}

.vault-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
}

.vault-back {
  transform: rotateY(180deg);
  border-color: var(--color-primary);
  background-color: rgba(15, 118, 110, 0.08);
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.card-chip {
  width: 20px;
  height: 14px;
  border-radius: 3px;
  background-color: #F59E0B;
}

.card-mask {
  font-family: ui-monospace, "JetBrains Mono", monospace;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-text);
}

.token-lock {
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--color-primary);
}

.token-hash {
  font-family: ui-monospace, "JetBrains Mono", monospace;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-text);
}

@keyframes vault-flip {
  0%, 35% { transform: rotateY(0deg); }
  50%, 85% { transform: rotateY(180deg); }
  100% { transform: rotateY(360deg); }
}

/* 3. Grounded AI Extraction Chips */
.micro-ai {
  width: 100%;
  max-width: 190px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ai-prompt-bar {
  font-family: ui-monospace, "JetBrains Mono", monospace;
  font-size: 0.75rem;
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 6px 10px;
}

.ai-chips-row {
  display: flex;
  gap: 6px;
}

.ai-chip {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  background-color: rgba(15, 118, 110, 0.12);
  color: var(--color-primary);
  animation: chip-pop 3.6s infinite ease-in-out;
}

.chip-2 { animation-delay: 0.4s; }
.chip-3 { animation-delay: 0.8s; }

@keyframes chip-pop {
  0%, 100% { transform: translateY(0); opacity: 0.75; }
  40% { transform: translateY(-2px); opacity: 1; }
}

/* 4. Circular Occupancy Gauge */
.micro-gauge {
  display: flex;
  align-items: center;
  gap: 14px;
}

.gauge-svg {
  width: 56px;
  height: 56px;
  transform: rotate(-90deg);
  flex-shrink: 0;
}

.gauge-track {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 5;
}

.gauge-fill {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 5;
  stroke-linecap: round;
  stroke-dasharray: 150.8;
  animation: gauge-sweep 4s infinite ease-in-out;
}

@keyframes gauge-sweep {
  0%, 100% { stroke-dashoffset: 62; }
  50% { stroke-dashoffset: 38; }
}

.gauge-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gauge-num {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.gauge-sub {
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .radar-sweep,
  .vault-flip-card,
  .ai-chip,
  .gauge-fill {
    animation: none;
  }
}

@media (max-width: 1279px) {
  .pillars-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
  }
}

@media (max-width: 639px) {
  .pillars-grid {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
</style>
