<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Vehicles &amp; Dhaka Location Hierarchy</h1>
        <p class="subtitle">Manage supported vehicle categories and District → Thana → Area coverage.</p>
      </div>
    </div>

    <div class="two-col">
      <!-- Vehicle Categories -->
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3>Vehicle Categories</h3>
            <p class="panel-sub">Add or toggle vehicle types used across pricing &amp; search.</p>
          </div>
        </div>

        <form @submit.prevent="addVehicle" class="structured-form">
          <label class="field-box">
            <span class="field-label">VEHICLE NAME</span>
            <input v-model="vtName" placeholder="e.g. Car / Sedan" required />
          </label>
          <label class="field-box">
            <span class="field-label">VEHICLE GROUP</span>
            <select v-model="vtGroup">
              <option value="2-Wheeler">2-Wheeler</option>
              <option value="3-Wheeler">3-Wheeler</option>
              <option value="Passenger">Passenger</option>
              <option value="Commercial">Commercial</option>
            </select>
          </label>
          <div class="field-action">
            <button class="btn btn-primary" type="submit">+ Add Vehicle</button>
          </div>
        </form>

        <div class="table-wrap">
          <div v-if="adminStore.vehicleTypes.length === 0" class="empty-state">No vehicle categories found.</div>
          <table v-else class="data-table">
            <thead><tr><th>Name</th><th>Group</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              <tr v-for="v in adminStore.vehicleTypes" :key="v.id">
                <td><strong>{{ v.name }}</strong></td>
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
      </div>

      <!-- Dhaka Locations -->
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3>Dhaka Locations</h3>
            <p class="panel-sub">Register District, Thana, and Area zones for parking discovery.</p>
          </div>
        </div>

        <form @submit.prevent="addLocation" class="structured-form three">
          <label class="field-box">
            <span class="field-label">NAME (EN / SLUG)</span>
            <input v-model="locName" placeholder="e.g. Gulshan-2" required />
            <small v-if="locErrors.name" class="field-err">{{ locErrors.name }}</small>
          </label>
          <label class="field-box">
            <span class="field-label">TYPE</span>
            <select v-model="locType">
              <option value="division">Division</option>
              <option value="district">District</option>
              <option value="thana">Thana / Zone</option>
              <option value="area">Area</option>
            </select>
            <small v-if="locErrors.type" class="field-err">{{ locErrors.type }}</small>
          </label>
          <label class="field-box">
            <span class="field-label">PARENT LOCATION</span>
            <select v-model="locParentId">
              <option :value="null">None (Root)</option>
              <option v-for="p in filteredParentLocations" :key="p.id" :value="p.id">
                {{ p.name }} ({{ p.type }})
              </option>
            </select>
            <small v-if="locErrors.parent_id" class="field-err">{{ locErrors.parent_id }}</small>
          </label>
          <div v-if="locSuccess" class="field-action full msg-ok">{{ locSuccess }}</div>
          <div v-if="locErrors.general" class="field-action full msg-err">{{ locErrors.general }}</div>
          <div class="field-action full">
            <button class="btn btn-primary" type="submit" :disabled="locSaving">
              {{ locSaving ? 'Saving...' : '+ Add Location' }}
            </button>
          </div>
        </form>

        <div class="table-wrap">
          <div v-if="adminStore.locations.length === 0" class="empty-state">No locations found.</div>
          <table v-else class="data-table">
            <thead><tr><th>Name</th><th>Type</th><th>Facilities</th></tr></thead>
            <tbody>
              <tr v-for="l in adminStore.locations" :key="l.id">
                <td>{{ l.name_en || l.name }}</td>
                <td><span class="badge">{{ l.type }}</span></td>
                <td>{{ l.parking_facilities_count || 0 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useAdminStore } from '../../stores/admin';

const adminStore = useAdminStore();
const vtName = ref('');
const vtGroup = ref('Passenger');
const locName = ref('');
const locType = ref('area');
const locParentId = ref(null);
const locSaving = ref(false);
const locSuccess = ref('');
const locErrors = reactive({ name: '', type: '', parent_id: '', general: '' });

const parentTypeMap = { division: null, district: 'division', thana: 'district', area: 'thana' };
const filteredParentLocations = computed(() => {
  const target = parentTypeMap[locType.value];
  if (!target) return [];
  return (adminStore.locations || []).filter((l) => l.type === target);
});

const addVehicle = async () => {
  try {
    await adminStore.createVehicleType({ name: vtName.value, group_name: vtGroup.value });
    vtName.value = '';
  } catch (err) {
    adminStore.notify(err.response?.data?.message || 'Failed to add vehicle category.', 'error');
  }
};

const addLocation = async () => {
  locErrors.name = '';
  locErrors.type = '';
  locErrors.parent_id = '';
  locErrors.general = '';
  locSuccess.value = '';
  locSaving.value = true;
  try {
    await adminStore.createLocation({
      name: locName.value.trim(),
      name_en: locName.value.trim(),
      type: locType.value,
      parent_id: locParentId.value,
    });
    locName.value = '';
    locParentId.value = null;
    locSuccess.value = 'Location added successfully.';
  } catch (err) {
    const errs = err.response?.data?.errors;
    if (errs) {
      if (errs.name) locErrors.name = errs.name[0];
      if (errs.type) locErrors.type = errs.type[0];
      if (errs.parent_id) locErrors.parent_id = errs.parent_id[0];
    }
    locErrors.general = err.response?.data?.message || 'Failed to add location.';
  } finally {
    locSaving.value = false;
  }
};

onMounted(() => {
  adminStore.fetchVehicleTypes();
  adminStore.fetchLocations();
});
</script>

<style scoped>
.two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 20px; align-items: start; }
.panel { padding: 22px; display: flex; flex-direction: column; gap: 18px; }
.panel-head h3 { margin: 0; font-size: 1.05rem; font-weight: 700; }
.panel-sub { margin: 3px 0 0; font-size: 0.82rem; color: var(--admin-muted, #64748b); }

.structured-form { display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; align-items: end; }
.structured-form.three { grid-template-columns: repeat(3, 1fr); }
@media (max-width: 640px) { .structured-form, .structured-form.three { grid-template-columns: 1fr; } }

.field-box { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.07em; color: var(--admin-muted, #64748b); text-transform: uppercase; }
.field-box input, .field-box select {
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.14));
  background: transparent;
  color: inherit;
  font-size: 0.86rem;
}
.field-box input:focus, .field-box select:focus {
  outline: none;
  border-color: #0e7a66;
  box-shadow: 0 0 0 3px rgba(14, 122, 102, 0.14);
}
.field-action.full { grid-column: 1 / -1; }
.table-wrap { overflow-x: auto; border-top: 1px solid var(--admin-border, rgba(15, 23, 42, 0.12)); padding-top: 8px; }
.btn-sm { padding: 5px 10px; font-size: 0.78rem; }
.field-err { color: #dc2626; font-size: 0.74rem; margin-top: 2px; }
.msg-ok { color: #16a34a; font-size: 0.82rem; font-weight: 600; }
.msg-err { color: #dc2626; font-size: 0.82rem; font-weight: 600; }
</style>
