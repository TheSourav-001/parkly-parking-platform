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

      <!-- Booking Activity & Facility Readiness Row -->
      <div class="analytics-row">
        <div class="panel analytics-card">
          <div class="panel-head activity-head">
            <div>
              <div class="activity-title-row">
                <h3>Booking Activity</h3>
                <span class="activity-total">{{ periodBookingsTotal }} {{ periodBookingsTotal === 1 ? 'booking' : 'bookings' }}</span>
              </div>
              <p class="panel-sub">Last {{ period === '7d' ? '7 days' : '30 days' }} by status</p>
            </div>
            <div class="status-legend" aria-label="Booking status legend">
              <span class="legend-chip"><i class="lg-dot lg-confirmed"></i>Confirmed</span>
              <span class="legend-chip"><i class="lg-dot lg-checked-in"></i>Checked in</span>
              <span class="legend-chip"><i class="lg-dot lg-pending"></i>Pending</span>
              <span class="legend-chip"><i class="lg-dot lg-cancelled"></i>Cancelled</span>
            </div>
          </div>

          <div class="stacked-plot">
            <div class="y-axis" aria-hidden="true">
              <span v-for="tick in yTicks" :key="tick" class="y-tick">{{ tick }}</span>
            </div>
            <div class="plot-area">
              <div class="grid-lines" aria-hidden="true">
                <div v-for="tick in yTicks" :key="tick" class="grid-line"></div>
              </div>
              <div class="columns-row">
                <div
                  v-for="(item, idx) in trends"
                  :key="item.date"
                  class="col-slot"
                  :tabindex="item.bookings > 0 ? 0 : -1"
                  :aria-label="`${item.label}: ${item.bookings} bookings`"
                >
                  <div v-if="item.bookings > 0" class="col-tooltip">
                    <strong>{{ item.label }} · {{ item.bookings }} {{ item.bookings === 1 ? 'booking' : 'bookings' }}</strong>
                    <div class="tt-rows">
                      <span v-if="item.confirmed">Confirmed: {{ item.confirmed }}</span>
                      <span v-if="item.checked_in">Checked in: {{ item.checked_in }}</span>
                      <span v-if="item.pending">Pending: {{ item.pending }}</span>
                      <span v-if="item.cancelled">Cancelled: {{ item.cancelled }}</span>
                    </div>
                  </div>
                  <div class="col-stack" :style="{ height: colHeight(item.bookings) }">
                    <div
                      v-for="seg in colSegments(item)"
                      :key="seg.key"
                      class="col-seg"
                      :class="{ 'is-top': seg.isTop }"
                      :style="{ height: seg.pct + '%', backgroundColor: seg.color }"
                    ></div>
                  </div>
                  <span v-if="period === '7d' || idx % 5 === 0 || idx === trends.length - 1" class="col-date">{{ item.label }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="pm-summary-row">
            <span class="pm-summary-label">Payment Methods:</span>
            <span v-if="paymentSegments.length === 0" class="pm-summary-empty">No successful payments in this period</span>
            <span v-else class="pm-summary-list">
              <span v-for="(seg, idx) in paymentSegments" :key="seg.method" class="pm-summary-item">
                <span class="pm-dot" :style="{ backgroundColor: seg.color }"></span>
                <span>{{ seg.label }} · {{ seg.count }} successful {{ seg.count === 1 ? 'payment' : 'payments' }} · {{ seg.percent }}%</span><span v-if="idx < paymentSegments.length - 1" class="pm-sep">·</span>
              </span>
            </span>
          </div>
        </div>

        <div class="panel analytics-card">
          <div class="panel-head">
            <div>
              <h3>Facility Readiness</h3>
              <p class="panel-sub">Active vs pending facilities</p>
            </div>
          </div>
          <div v-if="!kpis.facilities.total" class="empty-state">
            No facilities yet.
          </div>
          <div v-else class="readiness-wrap">
            <svg viewBox="0 0 36 36" class="donut-svg">
              <circle class="donut-ring" cx="18" cy="18" r="15.9" fill="transparent" stroke-width="3.2" />
              <circle
                class="donut-seg"
                cx="18" cy="18" r="15.9"
                fill="transparent"
                stroke-width="3.2"
                :stroke-dasharray="`${activePercent} ${100 - activePercent}`"
                stroke-dashoffset="25"
              />
              <text x="18" y="17.2" text-anchor="middle" class="donut-text">{{ kpis.facilities.active }} / {{ kpis.facilities.total }}</text>
              <text x="18" y="22.2" text-anchor="middle" class="donut-sub">Active facilities</text>
            </svg>
            <div class="readiness-counts">
              <div class="stat-row"><span><i class="dot dot-active"></i> Active</span><strong>{{ kpis.facilities.active }}</strong></div>
              <div class="stat-row"><span><i class="dot dot-pending"></i> Pending</span><strong>{{ kpis.facilities.pending_verification }}</strong></div>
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
const paymentMethods = computed(() => adminStore.overview?.payment_methods || []);
const recentBookings = computed(() => adminStore.overview?.recent_bookings || []);
const recentPayments = computed(() => adminStore.overview?.recent_payments || []);

const METHOD_COLORS = {
  bkash: '#0e7a66',
  nagad: '#0284c7',
  card: '#6366f1',
  rocket: '#14b8a6',
  upay: '#0f766e',
  other: '#64748b',
};

const formatMethodLabel = (method) => {
  const m = String(method || 'Other').trim();
  if (m.toLowerCase() === 'bkash') return 'bKash';
  return m.charAt(0).toUpperCase() + m.slice(1);
};

const paymentSegments = computed(() => {
  const total = paymentMethods.value.reduce((sum, item) => sum + Number(item.count || 0), 0);
  if (!total) return [];
  return paymentMethods.value.map((item) => {
    const key = String(item.method || 'other').toLowerCase();
    const count = Number(item.count || 0);
    return {
      method: item.method,
      label: formatMethodLabel(item.method),
      count,
      percent: Math.round((count / total) * 100),
      color: METHOD_COLORS[key] || METHOD_COLORS.other,
    };
  });
});

const activePercent = computed(() => {
  if (!kpis.value || !kpis.value.facilities.total) return 0;
  return Math.round((kpis.value.facilities.active / kpis.value.facilities.total) * 100);
});

const periodBookingsTotal = computed(() =>
  trends.value.reduce((sum, item) => sum + Number(item.bookings || 0), 0)
);

const maxDailyBookings = computed(() => {
  const maxVal = Math.max(0, ...trends.value.map((t) => Number(t.bookings || 0)));
  return Math.max(1, maxVal);
});

const yTicks = computed(() => {
  const max = maxDailyBookings.value;
  if (max <= 4) {
    return Array.from({ length: max + 1 }, (_, i) => max - i);
  }
  const step = Math.ceil(max / 4);
  const top = step * 4;
  return [top, step * 3, step * 2, step, 0];
});

const yMax = computed(() => yTicks.value[0] || 1);

const colHeight = (count) => {
  const n = Number(count || 0);
  if (n <= 0) return '0%';
  return `${Math.min(100, (n / yMax.value) * 100)}%`;
};

const colSegments = (item) => {
  const total = Number(item.bookings || 0);
  if (!total) return [];
  const defs = [
    { key: 'cancelled', count: Number(item.cancelled || 0), color: '#e11d48' },
    { key: 'pending', count: Number(item.pending || 0), color: '#f59e0b' },
    { key: 'checked_in', count: Number(item.checked_in || 0), color: '#6366f1' },
    { key: 'confirmed', count: Number(item.confirmed || 0), color: '#11a583' },
  ].filter((d) => d.count > 0);
  if (defs.length === 0 && total > 0) {
    return [{ key: 'confirmed', pct: 100, color: '#11a583', isTop: true }];
  }
  return defs.map((d, idx) => ({
    key: d.key,
    pct: (d.count / total) * 100,
    color: d.color,
    isTop: idx === 0,
  }));
};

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

.analytics-row {
  display: grid;
  grid-template-columns: 1.55fr 1fr;
  gap: 16px;
  align-items: start;
}

.analytics-card {
  animation: cardFadeIn 260ms ease-out both;
}

.activity-head {
  flex-wrap: wrap;
  gap: 12px;
}

.activity-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.activity-total {
  font-size: 0.78rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(17, 165, 131, 0.12);
  color: #11a583;
}

.status-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.75rem;
  color: var(--admin-muted);
}

.legend-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.lg-dot { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
.lg-confirmed { background: #11a583; }
.lg-checked-in { background: #6366f1; }
.lg-pending { background: #f59e0b; }
.lg-cancelled { background: #e11d48; }

.stacked-plot {
  display: flex;
  gap: 10px;
  height: 225px;
  padding-top: 12px;
}

.y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-bottom: 24px;
  font-size: 0.7rem;
  color: var(--admin-muted);
  text-align: right;
  min-width: 18px;
}

.plot-area {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.grid-lines {
  position: absolute;
  inset: 0 0 24px 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.grid-line {
  border-top: 1px dashed var(--admin-border);
  width: 100%;
}

.grid-line:last-child {
  border-top: 1px solid var(--admin-border);
}

.columns-row {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding-bottom: 24px;
}

.col-slot {
  position: relative;
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  outline: none;
}

.col-stack {
  width: 100%;
  max-width: 28px;
  display: flex;
  flex-direction: column;
  transition: height 0.3s ease;
}

.col-seg {
  width: 100%;
}

.col-seg.is-top {
  border-radius: 4px 4px 0 0;
}

.col-date {
  position: absolute;
  bottom: -22px;
  font-size: 0.68rem;
  color: var(--admin-muted);
  white-space: nowrap;
}

.col-tooltip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  background: var(--admin-surface, #0f172a);
  color: var(--admin-text, #f8fafc);
  border: 1px solid var(--admin-border);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 0.72rem;
  white-space: nowrap;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s;
  z-index: 10;
}

.col-slot:hover .col-tooltip,
.col-slot:focus-visible .col-tooltip {
  opacity: 1;
}

.tt-rows {
  display: flex;
  gap: 8px;
  margin-top: 2px;
  color: var(--admin-muted);
}

.pm-summary-row {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--admin-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
}

.pm-summary-label {
  font-weight: 600;
  color: var(--admin-muted);
}

.pm-summary-empty {
  color: var(--admin-muted);
}

.pm-summary-list {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.pm-summary-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}

.pm-sep {
  color: var(--admin-muted);
  margin-left: 2px;
}

.pm-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.readiness-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.donut-svg { width: 148px; height: 148px; flex-shrink: 0; }
.donut-ring { stroke: var(--admin-border); }
.donut-seg { stroke: #11a583; stroke-linecap: round; transition: stroke-dasharray 0.35s ease; }
.donut-text { font-size: 0.34rem; font-weight: 800; fill: currentColor; }
.donut-sub { font-size: 0.16rem; font-weight: 600; fill: var(--admin-muted, #94a3b8); }

.readiness-counts {
  width: 100%;
  display: flex;
  justify-content: center;
  gap: 24px;
}

.stat-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
}

.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; }
.dot-active { background: #11a583; }
.dot-pending { background: #818cf8; }

@keyframes cardFadeIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 900px) {
  .analytics-row { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .analytics-card,
  .pm-seg,
  .donut-seg {
    animation: none !important;
    transition: none !important;
  }
}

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
