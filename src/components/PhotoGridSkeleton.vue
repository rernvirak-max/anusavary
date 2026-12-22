<template>
  <div class="an-grid" aria-hidden="true">
    <div v-for="n in count" :key="n" class="an-skeleton an-grid-skeleton" />
  </div>
</template>

<script setup>
defineProps({
  count: { type: Number, default: 8 }
})
</script>

<style scoped>
.an-grid-skeleton {
  aspect-ratio: 1;
}
</style>
