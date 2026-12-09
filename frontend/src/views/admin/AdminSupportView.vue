<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Support Inbox & Newsletter</h1>
        <p class="subtitle">Resolve customer contact messages and export newsletter subscribers.</p>
      </div>
    </div>

    <div class="panel">
      <h3>Contact Messages</h3>
      <div v-if="adminStore.contactMessages.length === 0" class="empty-state">No support messages.</div>
      <table v-else class="data-table">
        <thead><tr><th>Sender</th><th>Topic</th><th>Message</th><th>Status</th><th>Update</th></tr></thead>
        <tbody>
          <tr v-for="m in adminStore.contactMessages" :key="m.id">
            <td><strong>{{ m.name }}</strong><div class="muted">{{ m.email }}</div></td>
            <td>{{ m.topic }}</td>
            <td class="msg-cell">{{ m.message }}</td>
            <td><span class="badge">{{ m.status }}</span></td>
            <td>
              <select :value="m.status" @change="adminStore.updateContactMessage(m.id, $event.target.value)">
                <option value="new">new</option>
                <option value="in_progress">in_progress</option>
                <option value="resolved">resolved</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>Newsletter Subscribers ({{ adminStore.subscribers.length }})</h3>
      </div>
      <div v-if="adminStore.subscribers.length === 0" class="empty-state">No subscribers yet.</div>
      <div v-else class="sub-list">
        <span v-for="s in adminStore.subscribers" :key="s.id" class="badge">{{ s.email }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useAdminStore } from '../../stores/admin';

const adminStore = useAdminStore();
onMounted(() => {
  adminStore.fetchContactMessages();
  adminStore.fetchSubscribers();
});
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.panel { background: var(--card-bg, #fff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 16px; overflow-x: auto; }
.panel h3 { margin: 0 0 12px; font-size: 1rem; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.muted { font-size: 0.78rem; color: var(--text-secondary, #64748b); }
.msg-cell { max-width: 300px; }
td select { padding: 6px 8px; border-radius: 6px; border: 1px solid var(--border-color, #cbd5e1); background: var(--card-bg, #fff); color: inherit; }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.sub-list { display: flex; flex-wrap: wrap; gap: 8px; }
.empty-state { padding: 20px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
