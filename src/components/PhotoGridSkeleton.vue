<template>
  <div
    class="an-dense-grid"
    :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
    aria-hidden="true"
  >
    <div v-for="n in count" :key="n" class="an-skeleton an-dense-grid__cell" />
  </div>
</template>

<script setup>
defineProps({
  count: { type: Number, default: 16 },
  columns: { type: Number, default: 4 }
})
</script>

<style scoped>
.an-dense-grid {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  gap: 1px;
}

.an-dense-grid__cell {
  aspect-ratio: 1;
}
</style>
