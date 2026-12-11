<script setup>
/**
 * HomePage Component
 * Orchestrates the full redesigned homepage experience per Master Prompt:
 * 1. HeroSection (Visual design kept, honest copy updated)
 * 2. SearchWidget (Direct Search + Ask Parkly AI with 3D Map)
 * 3. TrustStrip (Registered facilities, reported slots, live API stats)
 * 4. JourneyStory (600vh signature scroll parallax story with 6 steps)
 * 5. AISearchShowcase (Prompt examples, extracted chips, DB cards, what AI does/doesn't do)
 * 6. VehiclesAndPricing (Car, Motorcycle, Others + Instant server fee estimator)
 * 7. BookingAndInvoice (Book, Sandbox SSLCOMMERZ checkout, Sample invoice + Status Stepper)
 * 8. ForOperators (id: operators, benefits + interactive dashboard mock)
 * 9. DhakaCoverage (id: locations, Dhaka areas grid with facility counts)
 * 10. PrivacyAndSafety (On-click GPS, un-stored payment info, reported availability)
 * 11. RoadmapSection (Planned features: mobile app, ANPR hardware, more cities)
 * 12. FaqSection (id: support, accessible questions & answers)
 * 13. FinalCTA (Find parking & List your garage)
 */
import { ref } from 'vue'
import HeroSection from './home/HeroSection.vue'
import SearchWidget from './home/SearchWidget.vue'
import JourneyStory from './home/JourneyStory.vue'
import BookingAndInvoice from './home/BookingAndInvoice.vue'
import VehicleDeck from './home/VehicleDeck.vue'
import ForOperators from './home/ForOperators.vue'
import DhakaCoverage from './home/DhakaCoverage.vue'
import PrivacyAndSafety from './home/PrivacyAndSafety.vue'
import AreaCoveredMap from './home/AreaCoveredMap.vue'
import FaqSection from './home/FaqSection.vue'
import FinalCTA from './home/FinalCTA.vue'

const activeFeedback = ref('')

function handleScrollTo(id) {
  const element = document.getElementById(id)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' })
  }
}

function handleSearch(params) {
  const loc = params?.area || params?.thana || params?.district || params?.location || 'Dhaka'
  activeFeedback.value = `Searching parking in ${loc}...`
  setTimeout(() => {
    activeFeedback.value = ''
  }, 2500)
}

function handleAiSearch(query) {
  activeFeedback.value = `AI Recommendation: "${query}"...`
  setTimeout(() => {
    activeFeedback.value = ''
  }, 2500)
}
</script>

<template>
  <main class="parkly-homepage">
    <!-- Active Toast Feedback Notification -->
    <transition name="toast-slide">
      <div v-if="activeFeedback" class="feedback-toast" role="status">
        <span class="toast-dot"></span>
        <span class="toast-text">{{ activeFeedback }}</span>
      </div>
    </transition>

    <!-- 1. Hero Section (Visuals preserved, copy corrected) -->
    <HeroSection
      @explore="handleScrollTo('discovery')"
      @howItWorks="handleScrollTo('journey')"
    />

    <nav class="home-shortcuts" aria-label="Parking guide">
      <a href="#pricing">Vehicle rates <span aria-hidden="true">&#8600;</span></a>
      <a href="#booking-invoice">Booking &amp; invoice <span aria-hidden="true">&#8600;</span></a>
      <a href="#area-covered">Coverage map <span aria-hidden="true">&#8600;</span></a>
    </nav>

    <!-- 2. Search & Map Widget (Direct Search & Ask Parkly AI) -->
    <SearchWidget
      @search="handleSearch"
      @aiSearch="handleAiSearch"
    />

    <!-- 3. Signature Scroll Story (Replaces old 4 steps) -->
    <JourneyStory />

    <VehicleDeck />
    <BookingAndInvoice />

    <!-- 8. For Operators (id: operators) -->
    <ForOperators />

    <!-- 9. Dhaka Coverage (id: locations) -->
    <DhakaCoverage />



    <!-- 11. Area Covered Map (Dhaka City Coverage with Parkly Pins) -->
    <AreaCoveredMap />
    <PrivacyAndSafety />

    <!-- 12. Frequently Asked Questions (id: support) -->
    <FaqSection />

    <!-- 13. Final Call To Action -->
    <FinalCTA />
  </main>
</template>

<style scoped>
.parkly-homepage {
  width: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  background-color: var(--color-bg);
}

/* Homepage spacing and type scale. */
.parkly-homepage {
  --home-width: 76rem;
  --home-gutter: clamp(18px, 5vw, 72px);
}

.parkly-homepage :deep(:is(.search-widget-section, .booking-invoice-section,
  .for-operators-section, .dhaka-coverage-section, .privacy-safety-section,
  .area-covered-section, .parkly-faq-section, .final-cta-section)) {
  padding: clamp(24px, 3vw, 46px) var(--home-gutter);
}
.parkly-homepage :deep(:is(.booking-container, .operators-container, .coverage-container,
  .safety-container, .area-container, .faq-container, .cta-container, .search-widget-container)) {
  width: 100%;
  max-width: var(--home-width);
}
.parkly-homepage :deep(.section-header),
.parkly-homepage :deep(.discovery-header) {
  max-width: none;
  align-items: start;
  text-align: start;
  gap: 10px;
  padding-top: 18px;
  border-top: 1px solid var(--color-border);
  margin-bottom: clamp(14px, 2vw, 26px);
}
.parkly-homepage :deep(:is(.section-title, .discovery-title, .faq-serif-heading, .cta-title)) {
  font: 500 clamp(2.1rem, 4vw, 3.8rem)/1.04 var(--font-display);
  letter-spacing: -.045em;
  text-wrap: balance;
}
.parkly-homepage :deep(.hero-headline) {
  font-size: clamp(3rem, 6vw, 5.5rem);
  line-height: .99;
}
.parkly-homepage :deep(.hero-description) { max-width: 37ch; }
.parkly-homepage :deep(.pillars-grid) { gap: clamp(16px, 2.6vw, 38px); }
.parkly-homepage :deep(:is(.process-row, .op-feature-item, .table-data-row)) {
  border-bottom: 1px solid var(--color-border);
  padding-block: clamp(14px, 2vw, 24px);
}
.parkly-homepage :deep(.cta-stadium-card) {
  border: none;
  border-radius: 20px;
  padding: clamp(28px, 5vw, 72px);
}
@media (min-width: 900px) {
  .parkly-homepage :deep(.section-header.is-centered) {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(200px, .8fr);
    column-gap: clamp(24px, 4vw, 64px);
    align-items: end;
  }
  .parkly-homepage :deep(.section-header.is-centered .section-eyebrow) { grid-column: 1 / -1; }
  .parkly-homepage :deep(.section-subtitle) { max-width: 48ch; }
  .parkly-homepage :deep(.cta-stadium-card) {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 16px 40px;
  }
  .parkly-homepage :deep(.cta-buttons) { grid-column: 2; grid-row: 1 / 3; align-self: center; margin: 0; }
  .parkly-homepage :deep(.cta-sub) { grid-column: 1; }
}

.parkly-homepage :deep(.split-discovery-grid) {
  padding: clamp(10px, 1.8vw, 24px);
  border: 1px solid var(--color-border);
  border-radius: 24px;
  box-shadow: 0 16px 48px -36px rgba(7, 45, 35, .35);
}
.parkly-homepage :deep(.map-column) {
  min-width: 0;
  border-radius: 14px;
}
.parkly-homepage :deep(.vehicle-class-pills) { justify-content: flex-start; }
.parkly-homepage :deep(:is(.process-num, .op-num)) {
  font-family: var(--font-mono);
  font-size: .875rem;
  letter-spacing: .04em;
}
.parkly-homepage :deep(.faq-intro-col) {
  background: #103e35;
  border-radius: 18px;
}
.parkly-homepage :deep(.faq-intro-col :is(.faq-serif-heading, .faq-inline-link)) { color: white; }
.parkly-homepage :deep(.faq-intro-col :is(.faq-mono-eyebrow, .faq-intro-desc)) { color: #d3eee4; }
.parkly-homepage :deep(.dhaka-real-map-frame) {
  border-radius: 16px;
  height: clamp(320px, 54svh, 580px);
}
@media (min-width: 992px) {
  .parkly-homepage :deep(.split-discovery-grid) {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: clamp(20px, 2.5vw, 36px);
  }
  .parkly-homepage :deep(.discovery-header) {
    display: grid;
    grid-template-columns: 1fr minmax(220px, 34%);
    align-items: end;
  }
  .parkly-homepage :deep(.discovery-header .eyebrow) { grid-column: 1 / -1; }
}
@media (max-width: 600px) {
  .parkly-homepage :deep(.split-discovery-grid) { padding: 0; border: 0; box-shadow: none; }
  .parkly-homepage :deep(.map-column) { min-height: 320px; }
  .parkly-homepage :deep(.faq-intro-col) { padding: 26px 20px; }
}

.home-shortcuts {
  width: min(calc(100% - 2 * var(--home-gutter)), var(--home-width));
  margin-inline: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-block: 1px solid var(--color-border);
}
.home-shortcuts a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: clamp(10px, 1.4vw, 20px);
  color: var(--color-text);
  font-size: clamp(.8rem, 1.4vw, 1rem);
  font-weight: 600;
}
.home-shortcuts a + a { border-inline-start: 1px solid var(--color-border); }
.home-shortcuts span { color: var(--color-primary); transition: transform .2s ease; }
.home-shortcuts a:is(:hover, :focus-visible) span { transform: translate(2px, 2px); }
.parkly-homepage :deep(.story-static-header),
.parkly-homepage :deep(.deck-static-header) { padding-block: clamp(22px, 3vw, 40px) 12px; }
.parkly-homepage :deep(.editorial-booking-grid) { margin-bottom: 24px; gap: clamp(18px, 3vw, 36px); }
.parkly-homepage :deep(:is(.safety-container, .area-container)) { gap: 14px; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .parkly-homepage :deep(:is(.process-row, .policy-notched-item, .op-feature-item)) {
      animation: home-arrive linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 85%;
    }
  }
}
@keyframes home-arrive {
  from { opacity: .75; translate: 0 12px; }
  to { opacity: 1; translate: 0 0; }
}

/* Toast Feedback */
.feedback-toast {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 999;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background-color: var(--color-surface);
  border: 1.5px solid var(--color-primary);
  border-radius: var(--radius-pill, 999px);
  padding: 10px 20px;
  box-shadow: var(--shadow-elevation);
  backdrop-filter: blur(8px);
}

.toast-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--color-primary);
}

.toast-text {
  font-size: 0.84375rem;
  font-weight: 500;
  color: var(--color-text);
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all var(--transition-normal);
}

.toast-slide-enter-from,
.toast-slide-leave-to {
  opacity: 0;
  transform: translateY(16px);
}
</style>
