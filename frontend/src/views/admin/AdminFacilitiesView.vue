<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Facilities, Capacity & Pricing</h1>
        <p class="subtitle">Manage parking garages, verification status, vehicle rates, and live slots.</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ Add Facility</button>
    </div>

    <div class="filters-bar">
      <input v-model="search" type="search" placeholder="Search facility name or address..." @input="load" />
      <select v-model="verifiedFilter" @change="load">
        <option value="">All Verification</option>
        <option value="true">Verified</option>
        <option value="false">Pending Verification</option>
      </select>
      <select v-model="activeFilter" @change="load">
        <option value="">All Status</option>
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </select>
    </div>

    <div class="panel">
      <div v-if="loading" class="empty-state">Loading facilities...</div>
      <div v-else-if="adminStore.facilities.length === 0" class="empty-state">No facilities found.</div>
      <table v-else class="data-table">
        <thead>
          <tr>
            <th>Facility</th>
            <th>Location</th>
            <th>Verified</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in adminStore.facilities" :key="f.id">
            <td>
              <strong>{{ f.name }}</strong>
              <div class="muted">{{ f.address_text || f.address }}</div>
            </td>
            <td>{{ f.location ? (f.location.name || `${f.location.thana}, ${f.location.area}`) : '—' }}</td>
            <td>
              <button class="badge-btn" :class="f.is_verified ? 'ok' : 'warn'" @click="adminStore.toggleVerifyFacility(f.id)">
                {{ f.is_verified ? 'Verified' : 'Pending' }}
              </button>
            </td>
            <td><span class="badge">{{ f.is_active ? 'Active' : 'Inactive' }}</span></td>
            <td class="actions-cell">
              <button class="btn btn-ghost btn-sm" @click="openEdit(f)">Edit</button>
              <button class="btn btn-danger btn-sm" @click="confirmDelete(f)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Modal -->
    <div v-if="modalOpen" class="modal-backdrop">
      <div class="modal-card">
        <h3>{{ editingId ? 'Edit Facility' : 'Create Facility' }}</h3>
        <form @submit.prevent="saveFacility" class="form-grid">
          <label>Name * <input v-model="form.name" required /></label>
          <label>Address * <input v-model="form.address" required /></label>
          <label>Location ID * <input v-model.number="form.location_id" type="number" required /></label>
          <label>Latitude * <input v-model.number="form.latitude" type="number" step="any" required /></label>
          <label>Longitude * <input v-model.number="form.longitude" type="number" step="any" required /></label>
          <label>Operating Hours <input v-model="form.operating_hours" placeholder="24/7" /></label>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" @click="modalOpen = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Facility</button>
          </div>
        </form>
      </div>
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
const verifiedFilter = ref('');
const activeFilter = ref('');
const loading = ref(false);
const modalOpen = ref(false);
const editingId = ref(null);

const form = ref({
  name: '',
  address: '',
  location_id: 1,
  latitude: 23.7925,
  longitude: 90.4078,
  operating_hours: '24/7',
});

const load = async () => {
  loading.value = true;
  try {
    await adminStore.fetchFacilities({
      search: search.value || undefined,
      is_verified: verifiedFilter.value || undefined,
      is_active: activeFilter.value || undefined,
    });
  } finally {
    loading.value = false;
  }
};

const openCreate = () => {
  editingId.value = null;
  form.value = { name: '', address: '', location_id: 1, latitude: 23.7925, longitude: 90.4078, operating_hours: '24/7' };
  modalOpen.value = true;
};

const openEdit = (f) => {
  editingId.value = f.id;
  form.value = {
    name: f.name,
    address: f.address_text || f.address || '',
    location_id: f.location_id,
    latitude: f.latitude,
    longitude: f.longitude,
    operating_hours: f.operating_hours || '24/7',
  };
  modalOpen.value = true;
};

const saveFacility = async () => {
  if (editingId.value) {
    await adminStore.updateFacility(editingId.value, form.value);
  } else {
    await adminStore.createFacility(form.value);
  }
  modalOpen.value = false;
  await load();
};

const confirmDelete = async (f) => {
  if (window.confirm(`Delete "${f.name}"? This action cannot be undone.`)) {
    await adminStore.deleteFacility(f.id);
  }
};

onMounted(load);
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.filters-bar { display: flex; gap: 10px; flex-wrap: wrap; }
.filters-bar input, .filters-bar select { padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: transparent; color: inherit; }
.panel { background: transparent; border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.12)); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.muted { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.badge-btn { border: none; padding: 4px 10px; border-radius: 999px; font-size: 0.76rem; font-weight: 600; cursor: pointer; }
.badge-btn.ok { background: rgba(17, 165, 131, 0.15); color: #0e7a66; }
.badge-btn.warn { background: rgba(245, 158, 11, 0.16); color: #b45309; }
.badge { padding: 3px 8px; border-radius: 999px; font-size: 0.76rem; background: rgba(17, 165, 131, 0.12); color: #0e7a66; }
.actions-cell { display: flex; gap: 6px; }
.btn { padding: 8px 14px; border-radius: 8px; border: 1px solid transparent; cursor: pointer; font-weight: 600; font-size: 0.85rem; }
.btn-sm { padding: 5px 10px; font-size: 0.78rem; }
.btn-primary { background: #0e7a66; color: #fff; }
.btn-ghost { background: transparent; border-color: var(--border-color, #cbd5e1); color: inherit; }
.btn-danger { background: #dc2626; color: #fff; }
.modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: grid; place-items: center; z-index: 60; padding: 16px; }
.modal-card { background: var(--admin-sidebar-bg, #ffffff); border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.14)); border-radius: 14px; padding: 24px; width: 100%; max-width: 480px; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25); }
.form-grid { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
.form-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem; font-weight: 600; }
.form-grid input { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: transparent; color: inherit; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
