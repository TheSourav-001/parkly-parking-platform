<template>
  <div class="admin-page">
    <div class="page-header">
      <div>
        <h1>Reviews & Ratings Moderation</h1>
        <p class="subtitle">Publish, hide, delete reviews, or purge demo reviews.</p>
      </div>
      <button class="btn btn-danger" @click="confirmPurge">Purge Demo Reviews</button>
    </div>

    <div class="panel">
      <div v-if="adminStore.reviews.length === 0" class="empty-state">No reviews found.</div>
      <table v-else class="data-table">
        <thead><tr><th>Facility</th><th>User</th><th>Rating</th><th>Comment</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          <tr v-for="r in adminStore.reviews" :key="r.id">
            <td>{{ r.facility?.name || r.parking_facility?.name || '—' }}</td>
            <td>{{ r.user?.name || 'User' }} <span v-if="r.is_demo" class="badge warn">DEMO</span></td>
            <td>★ {{ r.rating }}/5</td>
            <td class="comment-cell">{{ r.body || r.comment }}</td>
            <td><span class="badge">{{ r.status }}</span></td>
            <td class="actions-cell">
              <button class="btn btn-ghost btn-sm" @click="adminStore.updateReviewStatus(r.id, r.status === 'hidden' ? 'published' : 'hidden')">
                {{ r.status === 'hidden' ? 'Publish' : 'Hide' }}
              </button>
              <button class="btn btn-danger btn-sm" @click="adminStore.deleteReview(r.id)">Delete</button>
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

const confirmPurge = async () => {
  if (window.confirm('Purge all demo reviews? This cannot be undone.')) {
    await adminStore.purgeDemoReviews();
  }
};

onMounted(() => adminStore.fetchReviews());
</script>

<style scoped>
.admin-page { display: flex; flex-direction: column; gap: 18px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h1 { margin: 0; font-size: 1.4rem; }
.subtitle { margin: 4px 0 0; color: var(--text-secondary, #64748b); font-size: 0.88rem; }
.panel { background: transparent; border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.12)); border-radius: 12px; padding: 16px; overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.data-table th, .data-table td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border-color, #e2e8f0); }
.comment-cell { max-width: 280px; }
.badge { padding: 2px 8px; border-radius: 999px; font-size: 0.74rem; background: rgba(17, 165, 131, 0.14); color: #0e7a66; }
.badge.warn { background: rgba(245, 158, 11, 0.16); color: #b45309; }
.actions-cell { display: flex; gap: 6px; }
.btn { padding: 6px 12px; border-radius: 6px; border: 1px solid transparent; cursor: pointer; font-weight: 600; font-size: 0.8rem; }
.btn-ghost { background: transparent; border-color: var(--border-color, #cbd5e1); color: inherit; }
.btn-danger { background: #dc2626; color: #fff; }
.empty-state { padding: 24px; text-align: center; color: var(--text-secondary, #64748b); }
</style>
