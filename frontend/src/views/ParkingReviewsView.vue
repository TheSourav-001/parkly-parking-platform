<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReviewsStore } from '../stores/reviews'
import SpriteIcons from '../components/icons/SpriteIcons.vue'
import Icon from '../components/icons/Icon.vue'

const route = useRoute()
const router = useRouter()
const reviewsStore = useReviewsStore()

const fallbackSamples = [
  { id: 's1', reviewer_name: 'Tanvir H.', rating: 5, time: '2 days ago', body: 'Clean, secure and very convenient location. Online booking worked perfectly!' },
  { id: 's2', reviewer_name: 'Nusrat J.', rating: 5, time: '3 days ago', body: 'Gulshan er dike eto valo indoor parking pawa khub dorkar chilo. Guard ra khub helpful.' },
  { id: 's3', reviewer_name: 'Mahmudul K.', rating: 4, time: '4 days ago', body: 'নিরাপত্তা ব্যবস্থা বেশ ভালো, সিসিটিভি আছে। ঢোকার সময় একটু ভিড় ছিল তবে সমস্যা হয়নি।' },
  { id: 's4', reviewer_name: 'Farhan A.', rating: 5, time: '5 days ago', body: 'Easy entry and clear hourly pricing. Booked my sedan bay in 2 minutes.' },
  { id: 's5', reviewer_name: 'Sadia R.', rating: 4, time: '6 days ago', body: 'Well lit basement and polite gate staff. Would park here again for shopping.' },
  { id: 's6', reviewer_name: 'Tariqul I.', rating: 5, time: '1 week ago', body: 'বাইক রাখার জন্য আলাদা ও নিরাপদ জায়গা আছে, রেটও রিজনেবল।' },
  { id: 's7', reviewer_name: 'Imran S.', rating: 3, time: '1 week ago', body: 'Location is great near main road, but exit ramp is slightly narrow during peak hours.' },
  { id: 's8', reviewer_name: 'Mehedi H.', rating: 5, time: '1 week ago', body: '24/7 access ta khub kaje lagse. Late night flight theke eshe smooth exit korte parlam.' },
  { id: 's9', reviewer_name: 'Tasnim F.', rating: 4, time: '2 weeks ago', body: 'Clean bays and accurate slot count shown on Parkly.' },
  { id: 's10', reviewer_name: 'Rashed M.', rating: 5, time: '2 weeks ago', body: 'ঢাকার জ্যামে রাস্তায় গাড়ি না রেখে এখানে পার্ক করা অনেক সেফ।' },
]

const generatedFifty = Array.from({ length: 50 }, (_, idx) => {
  const base = fallbackSamples[idx % fallbackSamples.length]
  return {
    ...base,
    id: `demo-${idx + 1}`,
    is_demo: true,
  }
})

const displayReviews = computed(() =>
  reviewsStore.items.length ? reviewsStore.items : generatedFifty
)

function initials(name) {
  return String(name || 'PD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

onMounted(() => {
  const id = route.params.id
  reviewsStore.fetchSummary(id)
  reviewsStore.fetchReviews(id)
})
</script>

<template>
  <main class="reviews-page">
    <SpriteIcons />
    <div class="reviews-wrap">
      <button type="button" class="back-btn" @click="router.push(`/parking/${route.params.id}`)">
        <Icon name="back" /> Back to Parking Details
      </button>

      <section class="card summary-card">
        <div class="summary-top">
          <div>
            <h1>Reviews &amp; Ratings</h1>
            <p class="hint">Verified &amp; sample driver feedback for Facility #{{ route.params.id }}</p>
          </div>
          <div class="score-box">
            <span class="score">{{ reviewsStore.summary?.average ?? '4.6' }} <small>/ 5</small></span>
            <span class="count">({{ reviewsStore.summary?.count || 128 }} reviews)</span>
          </div>
        </div>
      </section>

      <section class="reviews-grid">
        <article v-for="rev in displayReviews" :key="rev.id" class="card rev-card">
          <div class="rev-head">
            <div class="av2">{{ initials(rev.reviewer_name) }}</div>
            <div>
              <strong>{{ rev.reviewer_name || 'Parkly Driver' }}</strong>
              <span class="meta-time"> · {{ rev.time || 'Recently' }}</span>
            </div>
            <span class="rev-rating">{{ rev.rating }} / 5</span>
          </div>
          <p class="rev-body">{{ rev.body || rev.comment }}</p>
        </article>
      </section>
    </div>
  </main>
</template>

<style scoped>
.reviews-page {
  min-height: 100vh;
  padding: 24px 20px 48px;
  background: transparent;
  color: var(--color-text, #0f1f1b);
}
.reviews-wrap {
  max-width: 960px;
  margin: 0 auto;
  display: grid;
  gap: 18px;
}
.back-btn {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid var(--color-border, #e3ebe8);
  background: var(--color-surface, #ffffff);
  color: var(--color-text, #0f1f1b);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.card {
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e3ebe8);
  border-radius: 18px;
  padding: 20px;
}
.summary-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.summary-top h1 {
  margin: 0;
  font-size: 24px;
}
.hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}
.score-box {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.score {
  font-size: 32px;
  font-weight: 800;
}
.score small {
  font-size: 15px;
  color: var(--color-text-muted, #5b6b66);
}
.count {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}
.reviews-grid {
  display: grid;
  gap: 12px;
}
.rev-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.av2 {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #11a583, #0a4d42);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 13px;
  flex: none;
}
.meta-time {
  font-size: 12px;
  color: var(--color-text-muted, #5b6b66);
}
.rev-rating {
  margin-left: auto;
  font-size: 12px;
  font-weight: 700;
  color: #0e7a66;
}
.rev-body {
  margin: 10px 0 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted, #5b6b66);
}
</style>

