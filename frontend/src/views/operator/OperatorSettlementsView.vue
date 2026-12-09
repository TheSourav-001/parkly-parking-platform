<script setup>
import { onMounted, ref, watch } from 'vue'
import api from '../../services/api'

const isLoading = ref(true)
const errorMessage = ref('')
const period = ref('all')
const summary = ref({ count: 0, gross: 0, commission_rate: 0.1, commission: 0, net_payable: 0 })

async function loadData() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const res = await api.get('/api/v1/operator/dashboard/settlements', { params: { period: period.value } })
    summary.value = res.data?.data || { count: 0, gross: 0, commission_rate: 0.1, commission: 0, net_payable: 0 }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Could not load settlement report.'
  } finally {
    isLoading.value = false
  }
}

watch(period, loadData)
onMounted(loadData)
</script>

<template>
  <section class="ops-settlements">
    <header class="page-heading-row">
      <div>
        <p class="eyebrow">FINANCIALS</p>
        <h2>Settlement Report</h2>
        <p class="muted-copy">Server-calculated gross earnings, {{ Math.round((summary.commission_rate || 0.1) * 100) }}% platform commission, and net payable.</p>
      </div>
      <select v-model="period" class="compact-select" aria-label="Settlement period">
        <option value="all">All time</option>
        <option value="30d">Last 30 days</option>
        <option value="7d">Last 7 days</option>
      </select>
    </header>

    <div v-if="errorMessage" class="state-alert error" role="alert">{{ errorMessage }}</div>
    <div v-else-if="isLoading" class="surface-panel" style="padding: 32px; text-align: center;">Loading settlement data…</div>

    <template v-else>
      <div class="metric-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
        <article class="metric-card" style="padding: 18px;">
          <span class="metric-label">Gross Revenue ({{ summary.count }} paid bookings)</span>
          <strong class="metric-value">৳{{ Number(summary.gross).toLocaleString() }}</strong>
        </article>
        <article class="metric-card" style="padding: 18px;">
          <span class="metric-label">Platform Commission ({{ Math.round((summary.commission_rate || 0.1) * 100) }}%)</span>
          <strong class="metric-value">৳{{ Number(summary.commission).toLocaleString() }}</strong>
        </article>
        <article class="metric-card" style="padding: 18px;">
          <span class="metric-label">Net Payable</span>
          <strong class="metric-value" style="color: var(--color-primary);">৳{{ Number(summary.net_payable).toLocaleString() }}</strong>
        </article>
      </div>
    </template>
  </section>
</template>
