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

const activeStepLabel = (currentStep) => steps.find((step) => step.step === currentStep)?.label || ''
</script>

<template>
  <nav class="checkout-stepper" aria-label="Checkout Progress">
    <div class="stepper-card">
      <div
        v-for="(s, idx) in steps"
        :key="s.step"
        class="step-node"
        :class="{
          active: currentStep === s.step,
          completed: currentStep > s.step,
          upcoming: currentStep < s.step,
        }"
        :aria-current="currentStep === s.step ? 'step' : undefined"
      >
        <div class="step-circle">
          <svg v-if="currentStep > s.step" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span v-else>{{ s.step }}</span>
        </div>
        <div class="step-meta">
          <small>Step 0{{ s.step }}</small>
          <span class="step-text">{{ s.label }}</span>
        </div>
        <div v-if="idx < steps.length - 1" class="step-connector" aria-hidden="true"></div>
      </div>
      <p class="stepper-current" aria-live="polite">
        Step {{ currentStep }} of {{ steps.length }}: {{ activeStepLabel(currentStep) }}
      </p>
    </div>
  </nav>
</template>

<style scoped>
.checkout-stepper {
  width: 100%;
  margin-bottom: 24px;
}

.stepper-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 20px;
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: 14px;
  background: var(--color-surface, #ffffff);
  box-shadow: var(--sh-sm, 0 1px 2px rgba(10, 40, 34, 0.04));
}

.stepper-current {
  display: none;
}

.step-node {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.step-node:last-child {
  flex: 0 0 auto;
}

.step-circle {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.step-node.upcoming .step-circle {
  background: var(--color-surface-subtle, #f0faf6);
  border: 1.5px solid var(--color-border, #e3ebe8);
  color: var(--color-text-muted, #5b6b66);
}

.step-node.active .step-circle {
  background: var(--color-primary, #0e7a66);
  border: 1.5px solid var(--color-primary, #0e7a66);
  color: #ffffff;
  box-shadow: 0 0 0 4px rgba(14, 122, 102, 0.14);
}

.step-node.completed .step-circle {
  background: #063b33;
  border: 1.5px solid #063b33;
  color: #7be8c4;
}

[data-theme='dark'] .step-node.active .step-circle {
  color: #063b33;
}

.step-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  min-width: 0;
}

.step-meta small {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-muted, #5b6b66);
}

.step-text {
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  color: var(--color-text-muted, #5b6b66);
}

.step-node.active .step-text,
.step-node.completed .step-text {
  color: var(--color-text, #0f1f1b);
}

.step-connector {
  flex: 1;
  height: 2px;
  min-width: 16px;
  margin: 0 8px;
  border-radius: 2px;
  background: var(--color-border, #e3ebe8);
}

.step-node.completed .step-connector {
  background: var(--color-primary, #0e7a66);
}

@media (max-width: 720px) {
  .stepper-card {
    padding: 12px 14px;
  }
  .step-meta {
    display: none;
  }
  .stepper-current {
    display: block;
    margin: 8px 0 0;
    color: var(--color-text-muted, #5b6b66);
    font-size: 0.8125rem;
    font-weight: 600;
    text-align: center;
  }
}
</style>
