<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Vehicles & Dhaka Location Hierarchy</h1>
        <p class="subtitle">Manage supported vehicle categories and District → Thana → Area coverage.</p>
      </div>
    </div>

    <div class="two-col">
      <!-- Vehicle Types -->
      <div class="panel">
        <div class="panel-head">
          <h3>Vehicle Categories</h3>
          <form @submit.prevent="addVehicle" class="inline-form">
            <input v-model="vtName" placeholder="New vehicle name..." required />
            <select v-model="vtGroup">
              <option value="2-Wheeler">2-Wheeler</option>
              <option value="3-Wheeler">3-Wheeler</option>
              <option value="Passenger">Passenger</option>
              <option value="Commercial">Commercial</option>
            </select>
            <button class="btn btn-primary btn-sm" type="submit">Add</button>
          </form>
        </div>
        <table class="data-table">
          <thead><tr><th>Name</th><th>Group</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            <tr v-for="v in adminStore.vehicleTypes" :key="v.id">
              <td>{{ v.name }}</td>
              <td>{{ v.group_name }}</td>
              <td><span class="badge">{{ v.is_active ? 'Active' : 'Inactive' }}</span></td>
              <td>
                <button class="btn btn-ghost btn-sm" @click="adminStore.toggleVehicleType(v.id)">
                  {{ v.is_active ? 'Disable' : 'Enable' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Locations -->
      <div class="panel">
        <div class="panel-head">
          <h3>Dhaka Locations</h3>
          <form @submit.prevent="addLocation" class="inline-form">
            <input v-model="locDistrict" placeholder="District" required />
            <input v-model="locThana" placeholder="Thana" required />
            <input v-model="locArea" placeholder="Area" required />
            <button class="btn btn-primary btn-sm" type="submit">Add</button>
          </form>
        </div>
        <table class="data-table">
          <thead><tr><th>District</th><th>Thana</th><th>Area</th><th>Facilities</th></tr></thead>
          <tbody>
            <tr v-for="l in adminStore.locations" :key="l.id">
              <td>{{ l.district }}</td>
              <td>{{ l.thana }}</td>
              <td>{{ l.area }}</td>
              <td>{{ l.parking_facilities_count || 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useAdminStore } from '../../stores/admin';

const adminStore = useAdminStore();
const vtName = ref('');
const vtGroup = ref('Passenger');
const locDistrict = ref('Dhaka');
const locThana = ref('');
const locArea = ref('');

const addVehicle = async () => {
  await adminStore.createVehicleType({ name: vtName.value, group_name: vtGroup.value });
  vtName.value = '';
};

const addLocation = async () => {
  await adminStore.createLocation({ district: locDistrict.value, thana: locThana.value, area: locArea.value });
  locThana.value = '';
  locArea.value = '';
};

onMounted(() => {
  adminStore.fetchVehicleTypes();
  adminStore.fetchLocations();
});
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }
.panel { background: var(--card-bg, #fff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 16px; overflow-x: auto; }
.panel-head { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
.panel-head h3 { margin: 0; font-size: 1rem; }
.inline-form { display: flex; gap: 8px; flex-wrap: wrap; }
.inline-form input, .inline-form select { padding: 6px 10px; border-radius: 6px; border: 1px solid var(--border-color, #cbd5e1); background: var(--bg-primary, #f8fafc); color: inherit; font-size: 0.84rem; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.btn { padding: 6px 12px; border-radius: 6px; border: 1px solid transparent; cursor: pointer; font-weight: 600; font-size: 0.82rem; }
.btn-primary { background: #0e7a66; color: #fff; }
.btn-ghost { background: transparent; border-color: var(--border-color, #cbd5e1); color: inherit; }
</style>
