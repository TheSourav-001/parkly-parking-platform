<script setup>
/**
 * NotchedCard Component
 *
 * Reusable card with a 4/3 rounded cover (28px radius), a concave bottom-right
 * notch (block + two radial-gradient fillets), and a nested circular arrow disc.
 * Notch surface colour is driven by `--notch-surface` so it blends seamlessly
 * with the parent section background in both light and dark themes.
 */
defineProps({
  to: {
    type: [String, Object],
    default: null,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  surface: {
    type: String,
    default: 'var(--color-bg)',
  },
  accent: {
    type: String,
    default: 'var(--color-primary, #0F766E)',
  },
  tone: {
    type: String,
    default: 'teal',
  },
})
</script>

<template>
  <component
    :is="to ? 'router-link' : 'article'"
    :to="to || undefined"
    :aria-label="to ? title : undefined"
    class="notched-card group"
    :style="{ '--notch-surface': surface, '--notch-accent': accent }"
  >
    <!-- Cover with bottom-right concave notch -->
    <div class="notched-cover">
      <!-- Top-left badge & top-right meta -->
      <div class="cover-top-row">
        <div class="cover-badge-slot">
          <slot name="badge" />
        </div>
        <div class="cover-meta-slot">
          <slot name="meta" />
        </div>
      </div>

      <!-- Centered visual content (padded away from bottom-right notch) -->
      <div class="cover-center-slot">
        <slot name="cover" />
      </div>

      <!-- Concave bottom-right notch + 2 radial fillets + arrow disc -->
      <div v-if="to" class="notch-corner-wrap" aria-hidden="true">
        <span class="notch-fillet notch-fillet-top"></span>
        <span class="notch-fillet notch-fillet-left"></span>
        <div class="notch-block">
          <span class="notch-disc">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="notch-arrow"
            >
              <line x1="7" y1="17" x2="17" y2="7" />
              <polyline points="7 7 17 7 17 17" />
            </svg>
          </span>
        </div>
      </div>
    </div>

    <!-- Text below the cover -->
    <div class="notched-body">
      <h3 class="notched-title">{{ title }}</h3>
      <p class="notched-desc">{{ description }}</p>
    </div>
  </component>
</template>

<style scoped>
.notched-card {
  --notch-block: 80px;
  --notch-disc: 64px;
  --notch-fillet: 28px;

  display: flex;
  flex-direction: column;
  text-decoration: none;
  color: inherit;
  border-radius: 28px;
  outline: none;
  height: 100%;
}

.notched-card:focus-visible {
  box-shadow: 0 0 0 2px var(--notch-surface, var(--color-bg)),
    0 0 0 4px var(--notch-accent, #0F766E);
}

.notched-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 28px;
  overflow: hidden;
  border: 1px solid var(--color-border, #E2E8F0);
  background: linear-gradient(155deg, #F0FDFA 0%, #FFFFFF 100%);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px;
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease;
}

:global([data-theme='dark']) .notched-cover {
  background: linear-gradient(155deg, #0D2626 0%, #0F172A 100%);
  border-color: rgba(255, 255, 255, 0.12);
}

/* Subtle dotted texture at ~5% opacity */
.notched-cover::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(15, 118, 110, 0.06) 1px, transparent 1px);
  background-size: 14px 14px;
  pointer-events: none;
}

.notched-card:hover .notched-cover {
  border-color: var(--notch-accent, #0F766E);
}

.cover-top-row {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cover-center-slot {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 12px 24px 0;
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.notched-card:hover .cover-center-slot {
  transform: scale(1.03);
}

/* Bottom-right concave notch */
.notch-corner-wrap {
  position: absolute;
  right: 0;
  bottom: 0;
  width: calc(var(--notch-block) + var(--notch-fillet));
  height: calc(var(--notch-block) + var(--notch-fillet));
  pointer-events: none;
  z-index: 3;
}

.notch-block {
  position: absolute;
  right: 0;
  bottom: 0;
  width: var(--notch-block);
  height: var(--notch-block);
  background-color: var(--notch-surface, var(--color-bg));
  border-top-left-radius: calc(var(--notch-block) - var(--notch-disc) / 2);
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
}

.notch-fillet {
  position: absolute;
  width: var(--notch-fillet);
  height: var(--notch-fillet);
  background-color: transparent;
}

.notch-fillet-top {
  right: 0;
  bottom: var(--notch-block);
  background: radial-gradient(
    circle at 0 0,
    transparent var(--notch-fillet),
    var(--notch-surface, var(--color-bg)) calc(var(--notch-fillet) + 0.5px)
  );
}

.notch-fillet-left {
  right: var(--notch-block);
  bottom: 0;
  background: radial-gradient(
    circle at 0 0,
    transparent var(--notch-fillet),
    var(--notch-surface, var(--color-bg)) calc(var(--notch-fillet) + 0.5px)
  );
}

.notch-disc {
  width: var(--notch-disc);
  height: var(--notch-disc);
  border-radius: 999px;
  background-color: #F0FDFA;
  color: #0F766E;
  border: 1px solid rgba(15, 118, 110, 0.16);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
    background-color 0.3s ease,
    color 0.3s ease,
    border-color 0.3s ease;
}

:global([data-theme='dark']) .notch-disc {
  background-color: rgba(255, 255, 255, 0.08);
  color: #99F6E4;
  border-color: rgba(255, 255, 255, 0.14);
}

.notch-arrow {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.notched-card:hover .notch-disc,
.notched-card:focus-visible .notch-disc {
  transform: scale(1.05);
  background-color: var(--notch-accent, #0F766E);
  color: #FFFFFF;
  border-color: var(--notch-accent, #0F766E);
}

.notched-card:hover .notch-arrow,
.notched-card:focus-visible .notch-arrow {
  transform: translate(2px, -2px);
}

/* Text below cover */
.notched-body {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.notched-title {
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.035em;
  color: var(--color-text, #0F172A);
  margin: 0;
  padding-top: 10px;
  border-top: 1px solid var(--card-rule);
  text-wrap: balance;
}

.notched-desc {
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--color-text-muted, #64748B);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@media (max-width: 639px) {
  .notched-card {
    --notch-block: 66px;
    --notch-disc: 52px;
    --notch-fillet: 22px;
  }
}
</style>

