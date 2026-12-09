<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Operator Onboarding & Enquiries</h1>
        <p class="subtitle">Review garage operator applications, approve roles, or reject.</p>
      </div>
    </div>

    <div class="panel">
      <div v-if="adminStore.enquiries.length === 0" class="empty-state">No operator enquiries found.</div>
      <table v-else class="data-table">
        <thead><tr><th>Facility</th><th>Contact</th><th>Zone</th><th>Capacity</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          <tr v-for="e in adminStore.enquiries" :key="e.id">
            <td><strong>{{ e.facility_name }}</strong></td>
            <td>{{ e.contact_name }}<div class="muted">{{ e.email }} · {{ e.phone }}</div></td>
            <td>{{ e.location_zone }}</td>
            <td>{{ e.capacity || '—' }}</td>
            <td><span class="badge">{{ e.status }}</span></td>
            <td class="actions-cell">
              <button class="btn btn-primary btn-sm" @click="adminStore.updateEnquiry(e.id, { status: 'approved' })">Approve</button>
              <button class="btn btn-danger btn-sm" @click="adminStore.updateEnquiry(e.id, { status: 'rejected' })">Reject</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useAdminStore } from '../../stores/admin';

const adminStore = useAdminStore();
onMounted(() => adminStore.fetchEnquiries());
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.panel { background: transparent; border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.12)); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.muted { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.actions-cell { display: flex; gap: 6px; }
.btn { padding: 6px 10px; border-radius: 6px; border: none; cursor: pointer; font-weight: 600; font-size: 0.8rem; }
.btn-primary { background: #0e7a66; color: #fff; }
.btn-danger { background: #dc2626; color: #fff; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
