<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Payments & Invoices</h1>
        <p class="subtitle">Track SSLCommerz, bKash, Nagad, and card transactions.</p>
      </div>
      <button class="btn btn-ghost" @click="exportCsv">Export CSV</button>
    </div>

    <div class="filters-bar">
      <input v-model="search" type="search" placeholder="Search transaction ID..." @input="load" />
      <select v-model="status" @change="load">
        <option value="">All Statuses</option>
        <option value="paid">Paid</option>
        <option value="pending">Pending</option>
        <option value="failed">Failed</option>
        <option value="refunded">Refunded</option>
      </select>
    </div>

    <div class="panel">
      <div v-if="adminStore.payments.length === 0" class="empty-state">No payments found.</div>
      <table v-else class="data-table">
        <thead><tr><th>Transaction ID</th><th>Booking</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          <tr v-for="p in adminStore.payments" :key="p.id">
            <td><code>{{ p.transaction_id || p.id }}</code></td>
            <td>{{ p.booking?.booking_reference || '—' }}</td>
            <td>{{ p.method }}</td>
            <td>৳{{ p.amount }}</td>
            <td><span class="badge">{{ p.status }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useAdminStore } from '../../stores/admin';

const adminStore = useAdminStore();
const search = ref('');
const status = ref('');

const load = () => adminStore.fetchPayments({ search: search.value || undefined, status: status.value || undefined });

const exportCsv = () => {
  const rows = [['Transaction ID', 'Booking Ref', 'Method', 'Amount', 'Status']];
  adminStore.payments.forEach((p) => {
    rows.push([p.transaction_id || p.id, p.booking?.booking_reference || '', p.method, p.amount, p.status]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'parkly-payments.csv';
  a.click();
  URL.revokeObjectURL(url);
};

onMounted(load);
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.filters-bar { display: flex; gap: 10px; flex-wrap: wrap; }
.filters-bar input, .filters-bar select { padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: var(--card-bg, #fff); color: inherit; }
.panel { background: var(--card-bg, #fff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.btn { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: transparent; color: inherit; cursor: pointer; font-weight: 600; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
