<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Executive Overview</h1>
        <p class="subtitle">Real-time platform telemetry, revenue, and operational alerts.</p>
      </div>
      <div class="period-switch">
        <button :class="['btn', period === '7d' ? 'btn-primary' : 'btn-ghost']" @click="load('7d')">7 Days</button>
        <button :class="['btn', period === '30d' ? 'btn-primary' : 'btn-ghost']" @click="load('30d')">30 Days</button>
      </div>
    </div>

    <div v-if="adminStore.overviewLoading" class="skeleton-grid">
      <div v-for="i in 5" :key="i" class="skeleton-card"></div>
    </div>

    <div v-else-if="adminStore.overviewError" class="error-box">
      <p>{{ adminStore.overviewError }}</p>
      <button class="btn btn-primary" @click="load(period)">Retry</button>
    </div>

    <template v-else-if="kpis">
      <!-- Live KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Total Users</span>
          <strong class="kpi-value">{{ kpis.users.total }}</strong>
          <span class="kpi-meta">Drivers: {{ kpis.users.drivers }} · Operators: {{ kpis.users.operators }} · Admins: {{ kpis.users.admins }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Parking Facilities</span>
          <strong class="kpi-value">{{ kpis.facilities.active }} / {{ kpis.facilities.total }}</strong>
          <span class="kpi-meta">Verified: {{ kpis.facilities.verified }} · Pending: {{ kpis.facilities.pending_verification }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Bookings</span>
          <strong class="kpi-value">{{ kpis.bookings.total }}</strong>
          <span class="kpi-meta">Today: {{ kpis.bookings.today }} · Active: {{ kpis.bookings.active }} · Completed: {{ kpis.bookings.completed }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Total Revenue (BDT)</span>
          <strong class="kpi-value">৳{{ kpis.revenue.total.toLocaleString() }}</strong>
          <span class="kpi-meta">Today: ৳{{ kpis.revenue.today.toLocaleString() }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pending Inbox</span>
          <strong class="kpi-value">{{ kpis.inbox.pending_enquiries + kpis.inbox.unread_messages }}</strong>
          <span class="kpi-meta">Enquiries: {{ kpis.inbox.pending_enquiries }} · Messages: {{ kpis.inbox.unread_messages }}</span>
        </div>
      </div>

      <!-- Charts & Zone Demand -->
      <div class="two-col">
        <div class="panel">
          <h3>Booking & Revenue Trend ({{ period === '7d' ? 'Last 7 Days' : 'Last 30 Days' }})</h3>
          <div class="bar-chart">
            <div v-for="item in trends" :key="item.date" class="bar-col" :title="`${item.label}: ${item.bookings} bookings, ৳${item.revenue}`">
              <div class="bar-track">
                <div class="bar-fill" :style="{ height: barHeight(item.bookings) }"></div>
              </div>
              <span class="bar-label">{{ item.label }}</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <h3>Zone / Thana Demand</h3>
          <div v-if="zoneDemand.length === 0" class="empty-state">No booking demand data yet.</div>
          <div v-else class="zone-list">
            <div v-for="z in zoneDemand" :key="z.zone" class="zone-row">
              <span>{{ z.zone }}</span>
              <span class="badge">{{ z.bookings_count }} bookings</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="two-col">
        <div class="panel">
          <h3>Recent Bookings</h3>
          <div v-if="recentBookings.length === 0" class="empty-state">No recent bookings.</div>
          <table v-else class="data-table">
            <thead><tr><th>Ref</th><th>Driver</th><th>Facility</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="b in recentBookings" :key="b.id">
                <td><code>{{ b.booking_reference }}</code></td>
                <td>{{ b.user?.name || 'Guest' }}</td>
                <td>{{ b.parking_facility?.name || '—' }}</td>
                <td><span class="badge">{{ b.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="panel">
          <h3>Recent Payments</h3>
          <div v-if="recentPayments.length === 0" class="empty-state">No recent payments.</div>
          <table v-else class="data-table">
            <thead><tr><th>Txn ID</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="p in recentPayments" :key="p.id">
                <td><code>{{ p.transaction_id || p.id }}</code></td>
                <td>৳{{ p.amount }}</td>
                <td>{{ p.method }}</td>
                <td><span class="badge">{{ p.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useAdminStore } from '../../stores/admin';

const adminStore = useAdminStore();
const period = ref('7d');

const kpis = computed(() => adminStore.overview?.kpis);
const trends = computed(() => adminStore.overview?.trends || []);
const zoneDemand = computed(() => adminStore.overview?.zone_demand || []);
const recentBookings = computed(() => adminStore.overview?.recent_bookings || []);
const recentPayments = computed(() => adminStore.overview?.recent_payments || []);

const maxBookings = computed(() => Math.max(1, ...trends.value.map((t) => t.bookings)));
const barHeight = (count) => `${Math.max(6, Math.round((count / maxBookings.value) * 100))}%`;

const load = (p) => {
  period.value = p;
  adminStore.fetchOverview(p);
};

onMounted(() => load('7d'));
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 20px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h1 { margin: 0; font-size: 1.5rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.9rem; }
.period-switch { display: flex; gap: 8px; }
.kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }
.kpi-card { background: var(--card-bg, #fff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 6px; }
.kpi-label { font-size: 0.8rem; color: var(--text-secondary, #64748b); font-weight: 600; text-transform: uppercase; }
.kpi-value { font-size: 1.6rem; color: #0e7a66; }
.kpi-meta { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
.panel { background: var(--card-bg, #fff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 18px; }
.panel h3 { margin: 0 0 14px; font-size: 1rem; }
.bar-chart { display: flex; align-items: flex-end; gap: 6px; height: 160px; padding-top: 10px; overflow-x: auto; }
.bar-col { flex: 1; min-width: 24px; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; gap: 6px; }
.bar-track { width: 100%; max-width: 28px; height: 120px; background: rgba(17, 165, 131, 0.12); border-radius: 6px; display: flex; align-items: flex-end; overflow: hidden; }
.bar-fill { width: 100%; background: linear-gradient(180deg, #11a583, #0a4d42); border-radius: 6px; transition: height 0.25s; }
.bar-label { font-size: 0.68rem; color: var(--text-secondary, #64748b); white-space: nowrap; }
.zone-list { display: flex; flex-direction: column; gap: 10px; }
.zone-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-radius: 8px; background: var(--bg-primary, #f8fafc); }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.btn { padding: 8px 14px; border-radius: 8px; border: 1px solid transparent; cursor: pointer; font-weight: 600; font-size: 0.85rem; }
.btn-primary { background: #0e7a66; color: #fff; }
.btn-ghost { background: var(--card-bg, #fff); border-color: var(--border-color, #cbd5e1); color: inherit; }
.skeleton-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }
.skeleton-card { height: 100px; border-radius: 12px; background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: shimmer 1.2s infinite; }
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
.error-box, .empty-state { padding: 20px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
