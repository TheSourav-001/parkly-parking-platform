<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Audit Logs & System Tools</h1>
        <p class="subtitle">Immutable admin action trail, facility cache invalidation, and data integrity.</p>
      </div>
      <div class="actions-cell">
        <input v-model="actionFilter" type="search" placeholder="Filter action..." class="filter-input" @input="load" />
        <button class="btn btn-ghost" @click="exportCsv">Export CSV</button>
        <button class="btn btn-primary" @click="adminStore.clearFacilityCache()">Clear Facility Cache</button>
        <button class="btn btn-ghost" @click="checkIntegrity">Run Integrity Check</button>
      </div>
    </div>

    <div v-if="integrity" class="panel">
      <h3>Integrity Check Result: <span class="badge">{{ integrity.status }}</span></h3>
      <p class="muted">
        Facilities without location: {{ integrity.facilities_without_location }} ·
        Confirmed bookings without payment: {{ integrity.confirmed_bookings_without_payment }}
      </p>
    </div>

    <div class="panel">
      <div v-if="adminStore.auditLogs.length === 0" class="empty-state">No audit logs recorded yet.</div>
      <table v-else class="data-table">
        <thead><tr><th>Time</th><th>Admin</th><th>Action</th><th>Entity</th><th>IP</th></tr></thead>
        <tbody>
          <tr v-for="log in adminStore.auditLogs" :key="log.id">
            <td>{{ new Date(log.created_at).toLocaleString() }}</td>
            <td>{{ log.user?.name || 'System' }}</td>
            <td><code>{{ log.action }}</code></td>
            <td>{{ log.entity_type }} #{{ log.entity_id || '—' }}</td>
            <td>{{ log.ip_address }}</td>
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
const integrity = ref(null);
const actionFilter = ref('');

const load = () => adminStore.fetchAuditLogs({ action: actionFilter.value || undefined });

const checkIntegrity = async () => {
  integrity.value = await adminStore.runIntegrityCheck();
};

const exportCsv = () => {
  const rows = [['Time', 'Admin', 'Action', 'Entity', 'IP']];
  adminStore.auditLogs.forEach((l) => {
    rows.push([l.created_at, l.user?.name || 'System', l.action, `${l.entity_type} #${l.entity_id || ''}`, l.ip_address || '']);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'parkly-audit-logs.csv';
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
.actions-cell { display: flex; gap: 8px; }
.panel { background: transparent; border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.12)); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.muted { font-size: 0.82rem; color: var(--text-secondary, #64748b); }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.btn { padding: 8px 14px; border-radius: 8px; border: 1px solid transparent; cursor: pointer; font-weight: 600; font-size: 0.85rem; }
.btn-primary { background: #0e7a66; color: #fff; }
.btn-ghost { background: transparent; border-color: var(--border-color, #cbd5e1); color: inherit; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
