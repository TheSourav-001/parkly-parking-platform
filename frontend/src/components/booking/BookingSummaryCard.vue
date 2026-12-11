<script setup>
defineProps({
  facility: {
    type: Object,
    required: true,
  },
  selectedRate: {
    type: Object,
    default: null,
  },
  schedule: {
    type: Object,
    default: () => ({}),
  },
  quote: {
    type: Object,
    default: null,
  },
  submitLabel: {
    type: String,
    default: 'Continue to Review →',
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
  canProceed: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['submit'])
</script>

<template>
  <aside class="booking-summary-card">
    <div class="summary-head">
      <h3>Booking Summary</h3>
      <span class="badge-live">Live Rates</span>
    </div>

    <div class="summary-facility">
      <h4>{{ facility.name }}</h4>
      <p class="summary-address">{{ facility.address_text || facility.location?.name || 'Dhaka, Bangladesh' }}</p>
    </div>

    <div class="summary-divider"></div>

    <div class="summary-details-list">
      <div class="summary-row">
        <span>Vehicle Type</span>
        <strong>{{ selectedRate?.vehicle_type?.name || 'Select Vehicle' }}</strong>
      </div>

      <div class="summary-row">
        <span>Hourly Rate</span>
        <strong>৳{{ Number(selectedRate?.rate_amount || 0).toLocaleString() }} / hr</strong>
      </div>

      <div class="summary-row">
        <span>Parking Date</span>
        <strong>{{ schedule.date || 'Today' }}</strong>
      </div>

      <div class="summary-row">
        <span>Entry Time</span>
        <strong>{{ schedule.time || 'Select Time' }}</strong>
      </div>

      <div class="summary-row">
        <span>Duration</span>
        <strong>{{ Math.ceil((schedule.duration || 60) / 60) }} hr ({{ schedule.duration || 60 }} mins)</strong>
      </div>
    </div>

    <div class="summary-divider"></div>

    <!-- Cost Breakdown -->
    <div class="cost-breakdown">
      <div class="cost-row">
        <span>Parking Charge</span>
        <span>৳{{ (quote?.base_amount || 0).toLocaleString() }}</span>
      </div>
      <div class="cost-row">
        <span>Service Fee</span>
        <span>৳{{ (quote?.service_fee || 10).toLocaleString() }}</span>
      </div>
      <div class="cost-row total-row">
        <span>Total Payable</span>
        <strong class="total-price">৳{{ (quote?.total_amount || 0).toLocaleString() }}</strong>
      </div>
    </div>

    <button
      type="button"
      class="btn-checkout-primary"
      :disabled="!canProceed || isSubmitting"
      @click="$emit('submit')"
    >
      <span v-if="isSubmitting" class="spinner-sm"></span>
      <span>{{ isSubmitting ? 'Processing...' : submitLabel }}</span>
    </button>

    <div class="summary-guarantee">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
      <span>Guaranteed bay reservation &amp; instant gate pass.</span>
    </div>
  </aside>
</template>

<style scoped>
.booking-summary-card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e2e8f0);
  border-radius: var(--card-radius);
  padding: 22px;
  box-shadow: var(--card-shadow);
  position: sticky;
  top: 96px;
  border-block-start: 3px solid var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.summary-head h3 {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text, #111827);
  margin: 0;
}

.badge-live {
  font-size: 11px;
  font-weight: 700;
  background: rgba(13, 148, 136, 0.12);
  color: #0d9488;
  padding: 3px 8px;
  border-radius: 6px;
}

.summary-facility h4 {
  font-size: 15px;
  font-weight: 700;
  margin: 0 0 4px;
  color: var(--color-text, #111827);
}

.summary-address {
  font-size: 12px;
  color: var(--color-text-muted, #64748b);
  margin: 0;
  line-height: 1.4;
}

.summary-divider {
  height: 1px;
  background: var(--color-border, #e2e8f0);
  margin: 16px 0;
}

.summary-details-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.summary-row span {
  color: var(--color-text-muted, #64748b);
}

.summary-row strong {
  color: var(--color-text, #111827);
  font-weight: 600;
}

.cost-breakdown {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.cost-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--color-text-muted, #64748b);
}

.total-row {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text, #111827);
  padding-top: 8px;
  border-top: 1px dashed var(--color-border, #e2e8f0);
}

.total-price {
  color: #0d9488;
  font-size: 20px;
}

.btn-checkout-primary {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 20px;
  background: #0d9488;
  color: #ffffff;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.25);
}

.btn-checkout-primary:hover:not(:disabled) {
  background: #0f766e;
  transform: translateY(-1px);
}

.btn-checkout-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner-sm {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.summary-guarantee {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
  font-size: 11px;
  color: var(--color-text-muted, #94a3b8);
  text-align: center;
}
</style>
