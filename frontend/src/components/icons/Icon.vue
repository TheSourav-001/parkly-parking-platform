<script setup>
defineProps({
  name: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <svg class="parkly-sprite-icon" aria-hidden="true">
    <use :href="`#i-${name}`" />
  </svg>
</template>

<style scoped>
.parkly-sprite-icon {
  width: 1em;
  height: 1em;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
  display: inline-block;
}
</style>

