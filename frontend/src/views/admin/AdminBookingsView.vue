<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Bookings Management</h1>
        <p class="subtitle">Monitor reservations, update statuses, and auto-restore slots on cancellation.</p>
      </div>
      <button class="btn btn-ghost" @click="exportCsv">Export CSV</button>
    </div>

    <div class="filters-bar">
      <input v-model="search" type="search" placeholder="Search booking ref or driver..." @input="load" />
      <select v-model="status" @change="load">
        <option value="">All Statuses</option>
        <option value="pending">Pending</option>
        <option value="confirmed">Confirmed</option>
        <option value="checked_in">Checked In</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
      </select>
    </div>

    <div class="panel">
      <div v-if="adminStore.bookings.length === 0" class="empty-state">No bookings found.</div>
      <table v-else class="data-table">
        <thead><tr><th>Ref</th><th>Driver</th><th>Facility</th><th>Vehicle</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
        <tbody>
          <tr v-for="b in adminStore.bookings" :key="b.id">
            <td><code>{{ b.booking_reference }}</code></td>
            <td>{{ b.user?.name || 'Guest' }}</td>
            <td>{{ b.parking_facility?.name || '—' }}</td>
            <td>{{ b.vehicle_type?.name || '—' }}</td>
            <td>৳{{ b.total_amount || 0 }}</td>
            <td><span class="badge">{{ b.booking_status || b.status }}</span></td>
            <td>
              <select :value="b.booking_status || b.status" @change="adminStore.updateBookingStatus(b.id, $event.target.value)">
                <option value="pending">pending</option>
                <option value="confirmed">confirmed</option>
                <option value="checked_in">checked_in</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAdminStore } from '../../stores/admin';

const route = useRoute();
const adminStore = useAdminStore();
const search = ref(route.query.search || '');
const status = ref('');

const load = () => adminStore.fetchBookings({ search: search.value || undefined, status: status.value || undefined });

const exportCsv = () => {
  const rows = [['Reference', 'Driver', 'Facility', 'Status', 'Amount']];
  adminStore.bookings.forEach((b) => {
    rows.push([b.booking_reference, b.user?.name || 'Guest', b.parking_facility?.name || '', b.status, b.total_amount || 0]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'parkly-bookings.csv';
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
.filters-bar input, .filters-bar select, td select { padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: transparent; color: inherit; }
.panel { background: transparent; border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.12)); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.btn { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: transparent; color: inherit; cursor: pointer; font-weight: 600; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
