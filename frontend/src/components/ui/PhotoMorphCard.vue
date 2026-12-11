<script setup>
import { ref } from 'vue'

defineProps({
  image: { type: Object, required: true },
  title: { type: String, required: true },
  description: String,
  position: Number,
  count: Number,
})
defineEmits(['previous', 'next', 'expand'])
const pinned = ref(false)
const hovered = ref(false)
</script>

<template>
  <article class="morph-card" :class="{ open: pinned || hovered }"
    @pointerenter="hovered = $event.pointerType === 'mouse'"
    @pointerleave="hovered = false" @keydown.esc="pinned = hovered = false"
    @keydown.left.prevent="$emit('previous')" @keydown.right.prevent="$emit('next')">
    <div class="frame"><img :key="image.src" :src="image.src" :alt="image.alt" /></div>
    <button class="expand" type="button" @click="$emit('expand')">Expand photo ↗</button>
    <div class="caption">
      <div class="copy">
        <button class="title" type="button" :aria-pressed="pinned" @click="pinned = !pinned">{{ title }}</button>
        <p v-if="description">{{ description }}</p>
      </div>
      <div class="controls" aria-label="Gallery controls">
        <button v-if="count > 1" aria-label="Previous photo" @click="$emit('previous')">←</button>
        <span aria-live="polite">{{ position }} / {{ count }}</span>
        <button v-if="count > 1" aria-label="Next photo" @click="$emit('next')">→</button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.morph-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  min-height: clamp(280px, 35vw, 420px);
  background: var(--color-surface);
  color: white;
  border-radius: 22px;
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow);
}
.frame {
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  background: #16372e;
  transition: inset .48s cubic-bezier(.2,.78,.2,1), border-radius .48s;
}
.frame img { width: 100%; height: 100%; object-fit: cover; }
.frame::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 25%, rgba(7,24,20,.9)); }
.caption {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  flex-wrap: wrap; width: 100%; padding: clamp(16px, 3vw, 28px);
  background: linear-gradient(transparent, rgba(7,24,20,.82));
}
.copy { flex: 1 1 210px; min-width: 0; }
.title { padding: 0; border: 0; background: none; color: inherit; cursor: pointer; text-align: start; font: 500 clamp(1.4rem, 3vw, 2rem)/1.12 var(--font-display); }
.caption p { color: inherit; font-size: .875rem; margin-top: 4px; }
.controls { display: flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; }
.controls button, .expand {
  min-height: 44px; min-width: 44px; border-radius: 30px; cursor: pointer;
  border: 1px solid #ffffff60; color: white; background: rgba(10,32,26,.8);
}
.expand { position: absolute; top: 16px; right: 16px; padding-inline: 15px; backdrop-filter: blur(8px); }
.morph-card:is(.open, :has(:focus-visible)) .frame { inset: 7px 7px 30%; border-radius: 16px; }
.morph-card:is(.open, :has(:focus-visible)) .caption { color: var(--color-text); background: var(--color-surface); }
.morph-card:is(.open, :has(:focus-visible)) .frame::after { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .frame { transition: none; } }
</style>
