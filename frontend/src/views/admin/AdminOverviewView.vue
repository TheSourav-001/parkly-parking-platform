<template>
  <div class="admin-page">
    <!-- Header -->
    <div class="page-header">
      <div>
        <div class="title-row">
          <h1>Executive Overview</h1>
          <span class="live-pill"><span class="live-dot"></span> Live</span>
        </div>
        <p class="subtitle">Real-time platform telemetry, revenue, and operational alerts.</p>
      </div>
      <div class="header-actions">
        <div class="period-switch">
          <button :class="['seg-btn', period === '7d' ? 'active' : '']" @click="load('7d')">7 days</button>
          <button :class="['seg-btn', period === '30d' ? 'active' : '']" @click="load('30d')">30 days</button>
        </div>
        <button class="btn btn-ghost" @click="exportReport" :disabled="!kpis">Export report</button>
      </div>
    </div>

    <div v-if="adminStore.overviewLoading" class="kpi-grid">
      <div v-for="i in 5" :key="i" class="skeleton-card"></div>
    </div>

    <div v-else-if="adminStore.overviewError" class="panel error-box">
      <p>{{ adminStore.overviewError }}</p>
      <button class="btn btn-primary" @click="load(period)">Retry</button>
    </div>

    <template v-else-if="kpis">
      <!-- Attention Banner -->
      <div v-if="attentionCount > 0" class="attention-bar">
        <div class="attention-left">
          <span class="att-badge">{{ attentionCount }} items need attention</span>
          <span v-if="kpis.facilities.pending_verification > 0" class="att-chip">
            {{ kpis.facilities.pending_verification }} facilities pending
          </span>
          <span v-if="kpis.inbox.pending_enquiries > 0" class="att-chip">
            {{ kpis.inbox.pending_enquiries }} operator enquiries
          </span>
          <span v-if="kpis.inbox.unread_messages > 0" class="att-chip">
            {{ kpis.inbox.unread_messages }} unread messages
          </span>
        </div>
        <router-link to="/admin/enquiries" class="att-link">Open action queue →</router-link>
      </div>

      <!-- 5 KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">TOTAL REVENUE</span>
            <span class="kpi-icon">৳</span>
          </div>
          <strong class="kpi-value">৳{{ kpis.revenue.total.toLocaleString() }}</strong>
          <span class="kpi-meta">Today: ৳{{ kpis.revenue.today.toLocaleString() }}</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">BOOKINGS</span>
            <span class="kpi-icon">#</span>
          </div>
          <strong class="kpi-value">{{ kpis.bookings.total.toLocaleString() }}</strong>
          <span class="kpi-meta">Active: {{ kpis.bookings.active }} · Today: {{ kpis.bookings.today }}</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">PARKING FACILITIES</span>
            <span class="kpi-icon">P</span>
          </div>
          <strong class="kpi-value">{{ kpis.facilities.verified }} <small>/ {{ kpis.facilities.total }}</small></strong>
          <div class="mini-progress">
            <div class="mini-fill" :style="{ width: verifiedPercent + '%' }"></div>
          </div>
          <span class="kpi-meta">{{ kpis.facilities.verified }} active · {{ kpis.facilities.pending_verification }} pending</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">TOTAL USERS</span>
            <span class="kpi-icon">U</span>
          </div>
          <strong class="kpi-value">{{ kpis.users.total.toLocaleString() }}</strong>
          <span class="kpi-meta">Drivers: {{ kpis.users.drivers }} · Operators: {{ kpis.users.operators }}</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">PENDING INBOX</span>
            <span class="kpi-icon">!</span>
          </div>
          <strong class="kpi-value">{{ kpis.inbox.pending_enquiries + kpis.inbox.unread_messages }}</strong>
          <span class="kpi-meta">Enquiries: {{ kpis.inbox.pending_enquiries }} · Messages: {{ kpis.inbox.unread_messages }}</span>
        </div>
      </div>

      <!-- Trend & Donut Row -->
      <div class="analytics-row">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>Booking &amp; Revenue Trend</h3>
              <p class="panel-sub">Last {{ period === '7d' ? '7 days' : '30 days' }} activity</p>
            </div>
          </div>
          <div class="bar-chart">
            <div v-for="item in trends" :key="item.date" class="bar-col" :title="`${item.label}: ${item.bookings} bookings · ৳${item.revenue}`">
              <div class="bar-track">
                <div class="bar-fill" :style="{ height: barHeight(item.bookings) }"></div>
              </div>
              <span class="bar-label">{{ item.label }}</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>Facility Readiness</h3>
              <p class="panel-sub">Active vs pending facilities</p>
            </div>
          </div>
          <div class="donut-wrap">
            <svg viewBox="0 0 36 36" class="donut-svg">
              <circle class="donut-ring" cx="18" cy="18" r="15.9" fill="transparent" stroke-width="3.2" />
              <circle
                class="donut-seg"
                cx="18" cy="18" r="15.9"
                fill="transparent"
                stroke-width="3.2"
                :stroke-dasharray="`${verifiedPercent} ${100 - verifiedPercent}`"
                stroke-dashoffset="25"
              />
              <text x="18" y="19.5" text-anchor="middle" class="donut-text">{{ verifiedPercent }}%</text>
            </svg>
            <div class="donut-stats">
              <div class="stat-row"><span>Active</span><strong>{{ kpis.facilities.active }}</strong></div>
              <div class="stat-row"><span>Pending</span><strong>{{ kpis.facilities.pending_verification }}</strong></div>
              <div class="stat-row"><span>Completed Bookings</span><strong>{{ kpis.bookings.completed }}</strong></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Zone Demand & Action Queue -->
      <div class="two-col">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>Zone / Thana Demand</h3>
              <p class="panel-sub">Share of bookings by location</p>
            </div>
          </div>
          <div v-if="zoneDemand.length === 0" class="empty-state">No booking demand data yet.</div>
          <div v-else class="zone-list">
            <div v-for="z in zoneDemand" :key="z.zone" class="zone-item">
              <div class="zone-top">
                <span>{{ z.zone }}</span>
                <span class="zone-count">{{ z.bookings_count }} · {{ zoneShare(z.bookings_count) }}%</span>
              </div>
              <div class="zone-track">
                <div class="zone-fill" :style="{ width: zoneShare(z.bookings_count) + '%' }"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>Action Queue</h3>
              <p class="panel-sub">Quick operational shortcuts</p>
            </div>
          </div>
          <div class="queue-list">
            <div class="queue-item">
              <div>
                <strong>Facilities Verification</strong>
                <p>{{ kpis.facilities.pending_verification }} facilities awaiting review</p>
              </div>
              <router-link to="/admin/facilities" class="btn btn-ghost btn-sm">Review</router-link>
            </div>
            <div class="queue-item">
              <div>
                <strong>Operator Enquiries</strong>
                <p>{{ kpis.inbox.pending_enquiries }} pending applications</p>
              </div>
              <router-link to="/admin/enquiries" class="btn btn-ghost btn-sm">Open</router-link>
            </div>
            <div class="queue-item">
              <div>
                <strong>Support Inbox</strong>
                <p>{{ kpis.inbox.unread_messages }} unread customer messages</p>
              </div>
              <router-link to="/admin/support" class="btn btn-ghost btn-sm">Reply</router-link>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Bookings & Payments -->
      <div class="two-col">
        <div class="panel">
          <div class="panel-head row">
            <h3>Recent Bookings</h3>
            <router-link to="/admin/bookings" class="view-link">View all →</router-link>
          </div>
          <div v-if="recentBookings.length === 0" class="empty-state">No recent bookings.</div>
          <table v-else class="data-table">
            <thead><tr><th>Booking</th><th>Driver</th><th>Facility</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="b in recentBookings" :key="b.id">
                <td><code>{{ b.booking_reference }}</code></td>
                <td>{{ b.user?.name || 'Guest' }}</td>
                <td>{{ b.parking_facility?.name || '—' }}</td>
                <td><span class="badge">{{ b.booking_status || b.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="panel">
          <div class="panel-head row">
            <h3>Recent Payments</h3>
            <router-link to="/admin/payments" class="view-link">View all →</router-link>
          </div>
          <div v-if="recentPayments.length === 0" class="empty-state">No recent payments.</div>
          <table v-else class="data-table">
            <thead><tr><th>Txn ID</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="p in recentPayments" :key="p.id">
                <td><code>{{ p.gateway_transaction_id || p.transaction_id || p.id }}</code></td>
                <td>{{ p.payment_method || p.method || '—' }}</td>
                <td>৳{{ p.amount }}</td>
                <td><span class="badge">{{ p.payment_status || p.status }}</span></td>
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

const attentionCount = computed(() => {
  if (!kpis.value) return 0;
  return (
    (kpis.value.facilities.pending_verification || 0) +
    (kpis.value.inbox.pending_enquiries || 0) +
    (kpis.value.inbox.unread_messages || 0)
  );
});

const verifiedPercent = computed(() => {
  if (!kpis.value || !kpis.value.facilities.total) return 0;
  return Math.round((kpis.value.facilities.verified / kpis.value.facilities.total) * 100);
});

const totalZoneBookings = computed(() =>
  Math.max(1, zoneDemand.value.reduce((sum, z) => sum + Number(z.bookings_count || 0), 0))
);
const zoneShare = (count) => Math.round((Number(count || 0) / totalZoneBookings.value) * 100);

const maxBookings = computed(() => Math.max(1, ...trends.value.map((t) => t.bookings)));
const barHeight = (count) => `${Math.max(8, Math.round((count / maxBookings.value) * 100))}%`;

const load = (p) => {
  period.value = p;
  adminStore.fetchOverview(p);
};

const exportReport = () => {
  const rows = [['Date', 'Bookings', 'Revenue (BDT)']];
  trends.value.forEach((t) => rows.push([t.date, t.bookings, t.revenue]));
  const csv = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `parkly-overview-${period.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

onMounted(() => load('7d'));
</script>

<style scoped>
.title-row { display: flex; align-items: center; gap: 10px; }
.live-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 600; border: 1px solid rgba(17, 165, 131, 0.35); color: #11a583; }
.live-dot { width: 7px; height: 7px; border-radius: 999px; background: #11a583; }

.header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.period-switch { display: inline-flex; border: 1px solid var(--admin-border); border-radius: 10px; padding: 3px; gap: 3px; }
.seg-btn { padding: 6px 12px; border-radius: 7px; border: none; background: transparent; color: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
.seg-btn.active { background: #0e7a66; color: #fff; }

.attention-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 10px 16px; border-radius: 12px; border: 1px solid rgba(245, 158, 11, 0.35); background: rgba(245, 158, 11, 0.08); }
.attention-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 0.82rem; }
.att-badge { font-weight: 700; color: #f59e0b; }
.att-chip { padding: 2px 8px; border-radius: 6px; border: 1px solid var(--admin-border); font-size: 0.76rem; }
.att-link { color: #11a583; font-size: 0.82rem; font-weight: 600; text-decoration: none; }

.kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.kpi-card { padding: 16px; display: flex; flex-direction: column; gap: 8px;
  border-radius: 8px;
  border-block-start: 2px solid var(--card-rule);
  font-variant-numeric: tabular-nums;
}
.kpi-top { display: flex; justify-content: space-between; align-items: center; }
.kpi-label { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.07em; color: var(--admin-muted); }
.kpi-icon { width: 26px; height: 26px; border-radius: 7px; display: grid; place-items: center; font-size: 0.78rem; font-weight: 700; border: 1px solid var(--admin-border); color: #11a583; }
.kpi-value { font-size: 1.55rem; font-weight: 700; }
.kpi-value small { font-size: 0.9rem; font-weight: 500; color: var(--admin-muted); }
.kpi-meta { font-size: 0.76rem; color: var(--admin-muted); }
.mini-progress { height: 5px; border-radius: 999px; background: var(--admin-border); overflow: hidden; }
.mini-fill { height: 100%; background: #11a583; border-radius: 999px; }

.analytics-row { display: grid; grid-template-columns: 1.6fr 1fr; gap: 16px; }
.two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; }
@media (max-width: 960px) { .analytics-row { grid-template-columns: 1fr; } }

.panel { padding: 18px; }
.panel-head { margin-bottom: 14px; }
.panel-head.row { display: flex; justify-content: space-between; align-items: center; }
.panel-head h3 { margin: 0; font-size: 1rem; font-weight: 700; }
.panel-sub { margin: 2px 0 0; font-size: 0.8rem; color: var(--admin-muted); }
.view-link { font-size: 0.8rem; font-weight: 600; color: #11a583; text-decoration: none; }

.bar-chart { display: flex; align-items: flex-end; gap: 8px; height: 170px; overflow-x: auto; padding-top: 10px; }
.bar-col { flex: 1; min-width: 28px; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; gap: 6px; }
.bar-track { width: 100%; max-width: 30px; height: 130px; border: 1px solid var(--admin-border); border-radius: 6px; display: flex; align-items: flex-end; overflow: hidden; }
.bar-fill { width: 100%; background: linear-gradient(180deg, #11a583, #0a4d42); border-radius: 4px; transition: height 0.25s; }
.bar-label { font-size: 0.68rem; color: var(--admin-muted); white-space: nowrap; }

.donut-wrap { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.donut-svg { width: 120px; height: 120px; flex-shrink: 0; }
.donut-ring { stroke: var(--admin-border); }
.donut-seg { stroke: #11a583; stroke-linecap: round; }
.donut-text { font-size: 0.45rem; font-weight: 700; fill: currentColor; }
.donut-stats { flex: 1; display: flex; flex-direction: column; gap: 10px; min-width: 140px; }
.stat-row { display: flex; justify-content: space-between; font-size: 0.84rem; padding-bottom: 6px; border-bottom: 1px solid var(--admin-border); }

.zone-list { display: flex; flex-direction: column; gap: 12px; }
.zone-item { display: flex; flex-direction: column; gap: 5px; }
.zone-top { display: flex; justify-content: space-between; font-size: 0.84rem; font-weight: 500; }
.zone-count { font-size: 0.78rem; color: var(--admin-muted); }
.zone-track { height: 6px; border-radius: 999px; background: var(--admin-border); overflow: hidden; }
.zone-fill { height: 100%; background: linear-gradient(90deg, #0e7a66, #11a583); border-radius: 999px; }

.queue-list { display: flex; flex-direction: column; gap: 10px; }
.queue-item { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px; border-radius: 10px; border: 1px solid var(--admin-border); }
.queue-item strong { font-size: 0.86rem; display: block; }
.queue-item p { margin: 2px 0 0; font-size: 0.76rem; color: var(--admin-muted); }
.btn-sm { padding: 5px 10px; font-size: 0.78rem; text-decoration: none; }

.skeleton-card { height: 108px; border-radius: 14px; border: 1px solid var(--admin-border); }
.error-box { text-align: center; padding: 28px; }
</style>
