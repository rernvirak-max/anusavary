<template>
  <button type="button" class="an-album an-surface" @click="$emit('open')">
    <div class="an-album__cover">
      <img v-if="coverSrc" :src="coverSrc" :alt="name" />
      <span v-else class="an-muted">Cover photo will appear here</span>
    </div>
    <div class="an-album__meta">
      <strong>{{ name }}</strong>
      <span class="an-muted">{{ photoCountLabel }}</span>
    </div>
  </button>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  photoCount: { type: Number, default: 0 },
  coverSrc: { type: String, default: '' }
})

defineEmits(['open'])

const photoCountLabel = computed(() => {
  if (props.photoCount === 1) return '1 photo'
  return `${props.photoCount} photos`
})
</script>

<style scoped>
.an-album {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  overflow: hidden;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.an-album__cover {
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  background: color-mix(in srgb, var(--an-line) 55%, var(--an-surface));
  font-size: 0.9rem;
  text-align: center;
  padding: var(--an-space-3);
}

.an-album__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-album__meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--an-space-3) var(--an-space-4) var(--an-space-4);
}
</style>
