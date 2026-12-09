<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Users & Role Management</h1>
        <p class="subtitle">Manage drivers, operators, and administrators.</p>
      </div>
    </div>

    <div class="filters-bar">
      <input v-model="search" type="search" placeholder="Search name, email, or phone..." @input="load" />
      <select v-model="role" @change="load">
        <option value="">All Roles</option>
        <option value="driver">Driver</option>
        <option value="operator">Operator</option>
        <option value="admin">Admin</option>
      </select>
    </div>

    <div class="panel">
      <div v-if="adminStore.users.length === 0" class="empty-state">No users found.</div>
      <table v-else class="data-table">
        <thead><tr><th>User</th><th>Bookings</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          <tr v-for="u in adminStore.users" :key="u.id">
            <td>
              <strong>{{ u.name }}</strong>
              <div class="muted">{{ u.email }}</div>
            </td>
            <td>{{ u.bookings_count || 0 }}</td>
            <td>
              <select
                :value="u.role"
                :disabled="u.id === authStore.user?.id"
                :title="u.id === authStore.user?.id ? 'Cannot change your own role' : ''"
                @change="adminStore.updateUserRole(u.id, $event.target.value)"
              >
                <option value="driver">driver</option>
                <option value="operator">operator</option>
                <option value="admin">admin</option>
              </select>
            </td>
            <td><span class="badge">{{ u.is_active ? 'Active' : 'Suspended' }}</span></td>
            <td>
              <button
                class="btn btn-ghost btn-sm"
                :disabled="u.id === authStore.user?.id"
                :title="u.id === authStore.user?.id ? 'Cannot suspend your own account' : ''"
                @click="adminStore.toggleUserStatus(u.id)"
              >
                {{ u.is_active ? 'Suspend' : 'Activate' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useAdminStore } from '../../stores/admin';
import { useAuthStore } from '../../stores/auth';

const adminStore = useAdminStore();
const authStore = useAuthStore();
const search = ref('');
const role = ref('');

const load = () => adminStore.fetchUsers({ search: search.value || undefined, role: role.value || undefined });

onMounted(load);
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.filters-bar { display: flex; gap: 10px; flex-wrap: wrap; }
.filters-bar input, .filters-bar select, td select { padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border-color, #cbd5e1); background: var(--card-bg, #fff); color: inherit; }
.panel { background: var(--card-bg, #fff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.muted { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.btn { padding: 6px 10px; border-radius: 6px; border: 1px solid var(--border-color, #cbd5e1); background: transparent; color: inherit; cursor: pointer; font-weight: 600; font-size: 0.8rem; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
