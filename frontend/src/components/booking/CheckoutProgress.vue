<script setup>
defineProps({
  currentStep: {
    type: Number,
    required: true,
    default: 1,
  },
})

const steps = [
  { step: 1, label: 'Booking Details' },
  { step: 2, label: 'Review' },
  { step: 3, label: 'Payment' },
  { step: 4, label: 'Confirmation' },
]
</script>

<template>
  <nav class="checkout-stepper" aria-label="Checkout Progress">
    <div class="stepper-track">
      <div
        v-for="(s, idx) in steps"
        :key="s.step"
        class="step-node"
        :class="{
          active: currentStep === s.step,
          completed: currentStep > s.step,
          upcoming: currentStep < s.step,
        }"
      >
        <div class="step-circle">
          <span v-if="currentStep > s.step" class="check-mark">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </span>
          <span v-else>{{ s.step }}</span>
        </div>
        <span class="step-text">{{ s.label }}</span>
        <div v-if="idx < steps.length - 1" class="step-connector"></div>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.checkout-stepper {
  width: 100%;
  padding: 16px 0 24px;
}

.stepper-track {
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 640px;
  margin: 0 auto;
}

.step-node {
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
  flex: 1;
}

.step-node:last-child {
  flex: 0 0 auto;
}

.step-circle {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  transition: all 0.2s ease;
  flex: 0 0 26px;
}

.step-node.upcoming .step-circle {
  background: transparent;
  border: 1.5px solid #cbd5e1;
  color: #94a3b8;
}

.step-node.active .step-circle {
  background: #0d9488;
  border: 1.5px solid #0d9488;
  color: #ffffff;
}

.step-node.completed .step-circle {
  background: #0d9488;
  border: 1.5px solid #0d9488;
  color: #ffffff;
}

.step-text {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  color: #94a3b8;
}

.step-node.active .step-text {
  color: #0d9488;
  font-weight: 700;
}

.step-node.completed .step-text {
  color: #475569;
}

.step-connector {
  flex: 1;
  height: 1px;
  background: #e2e8f0;
  margin: 0 10px;
}

.step-node.completed .step-connector {
  background: #0d9488;
}

@media (max-width: 640px) {
  .step-text {
    display: none;
  }
}
</style>
