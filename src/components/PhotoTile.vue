<template>
  <button
    type="button"
    class="an-tile"
    :aria-label="label"
    @click="$emit('open')"
  >
    <img
      v-if="src"
      class="an-tile__image"
      :src="src"
      :alt="label"
      loading="lazy"
    />
    <span v-else class="an-tile__pending an-muted">
      Preview will appear after processing
    </span>
    <span v-if="caption" class="an-tile__caption">{{ caption }}</span>
  </button>
</template>

<script setup>
defineProps({
  src: { type: String, default: '' },
  label: { type: String, default: 'Photo' },
  caption: { type: String, default: '' }
})

defineEmits(['open'])
</script>

<style scoped>
.an-tile {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  border: 1px solid var(--an-line);
  border-radius: 14px;
  overflow: hidden;
  background: var(--an-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.an-tile__image,
.an-tile__pending {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

.an-tile__pending {
  display: grid;
  place-items: center;
  padding: var(--an-space-3);
  background: color-mix(in srgb, var(--an-line) 55%, var(--an-surface));
  font-size: 0.85rem;
  text-align: center;
}

.an-tile__caption {
  padding: var(--an-space-2) var(--an-space-3) var(--an-space-3);
  font-size: 0.9rem;
}
</style>
