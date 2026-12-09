<script setup>
import { onMounted, reactive, ref } from 'vue'
import AppButton from '../../components/common/AppButton.vue'
import Icon from '../../components/icons/Icon.vue'
import { operatorService } from '../../services/operatorService'

const isPreview = operatorService.isPreviewMode()
const reviews = ref([])
const facilities = ref([])
const summary = ref({ average: null, total_published: 0, distribution: [] })
const meta = ref({ current_page: 1, per_page: 10, total: 0, last_page: 1 })
const isLoading = ref(true)
const isLoadingFacilities = ref(true)
const errorMessage = ref('')
const facilitiesError = ref('')
const filters = reactive({
  facility_id: '',
  rating: '',
  sort: 'newest',
})

function errorText(error, fallback) {
  return error.response?.data?.message || error.message || fallback
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function ratingLabel(rating) {
  return `${rating} out of 5 stars`
}

async function loadFacilities() {
  isLoadingFacilities.value = true
  facilitiesError.value = ''
  try {
    const response = await operatorService.getFacilities({ per_page: 100 })
    facilities.value = response.data || []
  } catch (error) {
    facilitiesError.value = errorText(error, 'Could not load your facilities for filtering.')
  } finally {
    isLoadingFacilities.value = false
  }
}

async function loadReviews(page = 1) {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const params = {
      page,
      per_page: 10,
      sort: filters.sort,
    }
    if (filters.facility_id) params.facility_id = filters.facility_id
    if (filters.rating) params.rating = filters.rating

    const response = await operatorService.getReviews(params)
    reviews.value = response.data || []
    summary.value = response.summary || { average: null, total_published: 0, distribution: [] }
    meta.value = response.meta || { current_page: 1, per_page: 10, total: 0, last_page: 1 }
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load reviews for your facilities.')
  } finally {
    isLoading.value = false
  }
}

function applyFilters() {
  loadReviews(1)
}

function clearFilters() {
  filters.facility_id = ''
  filters.rating = ''
  filters.sort = 'newest'
  loadReviews(1)
}

onMounted(() => {
  loadFacilities()
  loadReviews()
})
</script>

<template>
  <section class="operator-reviews">
    <div class="reviews-heading">
      <div>
        <p class="reviews-eyebrow">CUSTOMER FEEDBACK</p>
        <h2>Reviews &amp; Ratings</h2>
        <p class="reviews-muted">Understand how customers experience your parking facilities.</p>
      </div>
      <span v-if="isPreview" class="preview-data-label"><Icon name="info" /> PREVIEW DATA</span>
    </div>

    <div v-if="facilitiesError" class="reviews-alert" role="alert">
      <span>{{ facilitiesError }}</span>
      <button type="button" @click="loadFacilities">Retry facility list</button>
    </div>

    <section class="rating-summary" aria-label="Published rating summary">
      <div class="average-rating">
        <p class="summary-label">AVERAGE RATING</p>
        <strong>{{ summary.average ?? '—' }}</strong>
        <span class="star-display" :aria-label="summary.average ? ratingLabel(Math.round(summary.average)) : 'No ratings yet'">
          <Icon v-for="star in 5" :key="star" name="star" :class="{ 'is-filled': summary.average && star <= Math.round(summary.average) }" />
        </span>
        <span class="published-count">{{ summary.total_published.toLocaleString() }} published {{ summary.total_published === 1 ? 'review' : 'reviews' }}</span>
      </div>

      <div class="rating-distribution" aria-label="Rating distribution">
        <div v-for="row in summary.distribution" :key="row.star" class="distribution-row">
          <span class="distribution-star">{{ row.star }} <Icon name="star" /></span>
          <div class="distribution-track" role="img" :aria-label="`${row.count} ${row.star}-star reviews`">
            <span :style="{ width: `${row.percent}%` }" />
          </div>
          <span class="distribution-count">{{ row.count }}</span>
        </div>
      </div>
    </section>

    <section class="reviews-filter-panel" aria-label="Review filters">
      <div class="filter-panel-heading">
        <div>
          <strong>Filter reviews</strong>
          <span>Refine by facility, rating, or date order.</span>
        </div>
        <button type="button" class="clear-filters" @click="clearFilters">Clear filters</button>
      </div>
      <div class="review-filter-controls">
        <label class="review-select">
          <span>Facility</span>
          <select v-model="filters.facility_id" aria-label="Facility" :disabled="isLoadingFacilities">
            <option value="">All facilities</option>
            <option v-for="facility in facilities" :key="facility.id" :value="String(facility.id)">
              {{ facility.name }}
            </option>
          </select>
        </label>
        <label class="review-select">
          <span>Star rating</span>
          <select v-model="filters.rating" aria-label="Star rating">
            <option value="">All ratings</option>
            <option v-for="rating in [5, 4, 3, 2, 1]" :key="rating" :value="String(rating)">
              {{ rating }} stars
            </option>
          </select>
        </label>
        <label class="review-select">
          <span>Sort by</span>
          <select v-model="filters.sort" aria-label="Sort by">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <AppButton variant="primary" size="md" @click="applyFilters">
          <Icon name="search" />
          Apply filters
        </AppButton>
      </div>
    </section>

    <div class="reviews-list-heading">
      <div>
        <h3>Customer reviews</h3>
        <p>Showing {{ reviews.length }} of {{ meta.total }} reviews on this page.</p>
      </div>
      <span v-if="isPreview" class="preview-data-label compact-preview-label">PREVIEW DATA</span>
    </div>

    <div v-if="errorMessage" class="reviews-alert" role="alert">
      <span>{{ errorMessage }}</span>
      <button type="button" @click="loadReviews(meta.current_page)">Retry</button>
    </div>

    <div v-if="isLoading" class="reviews-state" role="status">Loading reviews…</div>
    <div v-else-if="!errorMessage && reviews.length === 0" class="reviews-state empty-reviews">
      <span class="empty-star"><Icon name="star" /></span>
      <strong>No reviews found</strong>
      <p>{{ meta.total ? 'Try adjusting your filters.' : 'Customer reviews for your facilities will appear here.' }}</p>
      <button v-if="filters.facility_id || filters.rating" type="button" @click="clearFilters">Clear filters</button>
    </div>

    <div v-else-if="!errorMessage" class="review-list">
      <article v-for="review in reviews" :key="review.id" class="review-card">
        <div class="review-card-top">
          <div class="review-customer">
            <span class="customer-avatar" aria-hidden="true">{{ (review.customer_name || 'C').charAt(0).toUpperCase() }}</span>
            <div>
              <strong>{{ review.customer_name || 'Customer' }}</strong>
              <time :datetime="review.reviewed_at">{{ formatDate(review.reviewed_at) }}</time>
            </div>
          </div>
          <span class="review-status" :class="`status-${review.status}`">{{ review.status }}</span>
        </div>

        <div class="review-card-rating">
          <span class="review-stars" :aria-label="ratingLabel(review.rating)">
            <Icon v-for="star in 5" :key="star" name="star" :class="{ 'is-filled': star <= review.rating }" />
          </span>
          <span class="review-facility">{{ review.facility?.name || 'Facility' }}</span>
        </div>
        <p class="review-comment">{{ review.comment }}</p>
      </article>
    </div>

    <nav v-if="!isLoading && !errorMessage && meta.total > 0" class="review-pagination" aria-label="Review pages">
      <span>Page {{ meta.current_page }} of {{ meta.last_page }}</span>
      <div>
        <button type="button" :disabled="meta.current_page <= 1" @click="loadReviews(meta.current_page - 1)">Previous</button>
        <button type="button" :disabled="meta.current_page >= meta.last_page" @click="loadReviews(meta.current_page + 1)">Next</button>
      </div>
    </nav>
  </section>
</template>

<style scoped>
.operator-reviews {
  display: grid;
  gap: 22px;
}

.reviews-heading,
.reviews-list-heading,
.filter-panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.reviews-eyebrow,
.summary-label {
  margin: 0 0 8px;
  color: var(--color-primary);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .12em;
}

.reviews-heading h2 {
  margin: 0;
  font-size: clamp(24px, 3vw, 32px);
  letter-spacing: -.04em;
}

.reviews-muted,
.reviews-list-heading p {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 13px;
}

.preview-data-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border: 1px solid color-mix(in srgb, #d97706 35%, var(--color-border));
  border-radius: 999px;
  color: #a16207;
  background: color-mix(in srgb, #f59e0b 10%, var(--color-surface));
  font-size: 9px;
  font-weight: 850;
  letter-spacing: .08em;
  white-space: nowrap;
}

.preview-data-label :deep(.parkly-sprite-icon) {
  width: 13px;
}

.rating-summary {
  display: grid;
  grid-template-columns: minmax(200px, .75fr) minmax(250px, 1.25fr);
  gap: 25px;
  padding: 22px 24px;
  border: 1px solid var(--color-border);
  border-radius: 15px;
  background: var(--color-surface);
}

.average-rating {
  display: grid;
  justify-items: start;
  align-content: center;
  gap: 8px;
}

.average-rating > strong {
  font-size: 42px;
  line-height: 1;
  letter-spacing: -.05em;
}

.star-display,
.review-stars {
  display: inline-flex;
  gap: 3px;
  color: var(--color-border-strong, #cbd5e1);
}

.star-display :deep(.parkly-sprite-icon),
.review-stars :deep(.parkly-sprite-icon) {
  width: 16px;
  height: 16px;
  fill: transparent;
}

.star-display :deep(.is-filled),
.review-stars :deep(.is-filled) {
  color: #e6a700;
  fill: #e6a700;
}

.published-count {
  color: var(--color-text-muted);
  font-size: 12px;
}

.rating-distribution {
  display: grid;
  align-content: center;
  gap: 9px;
}

.distribution-row {
  display: grid;
  grid-template-columns: 39px minmax(60px, 1fr) 25px;
  align-items: center;
  gap: 10px;
  color: var(--color-text-muted);
  font-size: 11px;
}

.distribution-star {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.distribution-star :deep(.parkly-sprite-icon) {
  width: 12px;
  height: 12px;
  color: #e6a700;
  fill: #e6a700;
}

.distribution-track {
  height: 7px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--color-surface-subtle);
}

.distribution-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #e6a700;
}

.distribution-count {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.reviews-filter-panel {
  display: grid;
  gap: 17px;
  padding: 18px 20px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
}

.filter-panel-heading strong {
  display: block;
  font-size: 13px;
}

.filter-panel-heading span {
  display: block;
  margin-top: 4px;
  color: var(--color-text-muted);
  font-size: 11px;
}

.clear-filters {
  padding: 5px 0;
  border: 0;
  color: var(--color-primary);
  background: transparent;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.review-filter-controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(130px, 1fr)) auto;
  align-items: end;
  gap: 12px;
}

.review-select {
  display: grid;
  gap: 7px;
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 650;
}

.review-select select {
  width: 100%;
  min-height: 42px;
  padding: 0 11px;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  color: var(--color-text);
  background: var(--color-bg);
  font: inherit;
  font-size: 12px;
}

.reviews-list-heading {
  margin-top: 3px;
}

.reviews-list-heading h3 {
  margin: 0;
  font-size: 17px;
  letter-spacing: -.02em;
}

.compact-preview-label {
  display: none;
}

.reviews-alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, #dc2626 30%, var(--color-border));
  border-radius: 10px;
  color: #b91c1c;
  background: color-mix(in srgb, #dc2626 7%, var(--color-surface));
  font-size: 12px;
}

.reviews-alert button,
.empty-reviews button {
  border: 0;
  color: var(--color-primary);
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.review-list {
  display: grid;
  gap: 12px;
}

.review-card {
  display: grid;
  gap: 14px;
  padding: 19px 21px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
}

.review-card-top,
.review-customer,
.review-card-rating {
  display: flex;
  align-items: center;
}

.review-card-top {
  justify-content: space-between;
  gap: 12px;
}

.review-customer {
  min-width: 0;
  gap: 11px;
}

.customer-avatar {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  border-radius: 12px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 13px;
  font-weight: 800;
}

.review-customer > div {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.review-customer strong {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.review-customer time {
  color: var(--color-text-muted);
  font-size: 10px;
}

.review-status {
  padding: 5px 9px;
  border-radius: 999px;
  color: var(--color-text-muted);
  background: var(--color-surface-subtle);
  font-size: 9px;
  font-weight: 750;
  text-transform: capitalize;
}

.review-status.status-published {
  color: #15803d;
  background: color-mix(in srgb, #22c55e 12%, var(--color-surface));
}

.review-status.status-pending {
  color: #a16207;
  background: color-mix(in srgb, #f59e0b 13%, var(--color-surface));
}

.review-status.status-hidden {
  color: #b91c1c;
  background: color-mix(in srgb, #ef4444 10%, var(--color-surface));
}

.review-card-rating {
  flex-wrap: wrap;
  gap: 12px;
}

.review-facility {
  padding-left: 12px;
  border-left: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 11px;
}

.review-comment {
  margin: 0;
  color: var(--color-text);
  font-size: 12px;
  line-height: 1.7;
}

.reviews-state {
  display: grid;
  min-height: 160px;
  place-content: center;
  justify-items: center;
  gap: 9px;
  border: 1px dashed var(--color-border);
  border-radius: 14px;
  color: var(--color-text-muted);
  font-size: 12px;
  text-align: center;
}

.empty-reviews strong {
  color: var(--color-text);
  font-size: 14px;
}

.empty-reviews p {
  margin: 0;
}

.empty-star :deep(.parkly-sprite-icon) {
  width: 24px;
  height: 24px;
  color: #e6a700;
}

.review-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--color-text-muted);
  font-size: 11px;
}

.review-pagination > div {
  display: flex;
  gap: 8px;
}

.review-pagination button {
  min-height: 35px;
  padding: 0 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.review-pagination button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

@media (max-width: 760px) {
  .rating-summary {
    grid-template-columns: 1fr;
  }

  .review-filter-controls {
    grid-template-columns: repeat(2, minmax(120px, 1fr));
  }

  .review-filter-controls :deep(.parkly-button) {
    grid-column: 1 / -1;
  }
}

@media (max-width: 480px) {
  .reviews-heading {
    align-items: flex-start;
  }

  .reviews-heading > .preview-data-label {
    display: none;
  }

  .compact-preview-label {
    display: inline-flex;
  }

  .review-filter-controls {
    grid-template-columns: 1fr;
  }

  .review-filter-controls :deep(.parkly-button) {
    grid-column: auto;
  }

  .reviews-filter-panel,
  .rating-summary,
  .review-card {
    padding: 16px;
  }
}
</style>
