<template>
  <button
    ref="root"
    type="button"
    class="an-cell"
    :class="{ 'an-cell--selected': selected, 'an-cell--selecting': selecting }"
    :aria-label="label"
    :aria-pressed="selecting ? selected : undefined"
    @click="onClick"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointerleave="onPointerUp"
    @pointerenter="onPointerEnter"
  >
    <img
      v-if="src && visible"
      class="an-cell__image"
      :src="src"
      :alt="label"
      loading="lazy"
    />
    <span v-else-if="!src" class="an-cell__pending">No preview yet</span>
    <span v-else class="an-skeleton an-cell__pending" />
    <span v-if="selecting" class="an-cell__check" aria-hidden="true">
      <q-icon :name="selected ? 'check_circle' : 'radio_button_unchecked'" />
    </span>
  </button>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

defineProps({
  src: { type: String, default: '' },
  label: { type: String, default: 'Photo' },
  selecting: { type: Boolean, default: false },
  selected: { type: Boolean, default: false }
})

const emit = defineEmits(['open', 'longpress', 'dragenter'])

const visible = ref(false)
const root = ref(null)
let pressTimer = 0
let longPressed = false
let observer

function onClick() {
  if (longPressed) {
    longPressed = false
    return
  }
  emit('open')
}

function onPointerDown() {
  longPressed = false
  pressTimer = window.setTimeout(() => {
    longPressed = true
    emit('longpress')
  }, 420)
}

function onPointerUp() {
  window.clearTimeout(pressTimer)
}

function onPointerEnter() {
  emit('dragenter')
}

onMounted(() => {
  observer = new IntersectionObserver(
    entries => {
      if (entries.some(entry => entry.isIntersecting)) visible.value = true
    },
    { rootMargin: '200px' }
  )
  if (root.value) observer.observe(root.value)
  else visible.value = true
})

onUnmounted(() => {
  observer?.disconnect()
  window.clearTimeout(pressTimer)
})
</script>

<style scoped>
.an-cell {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 6px;
  background: color-mix(in srgb, var(--an-line) 55%, var(--an-paper));
  color: var(--an-muted);
  animation: an-fade-in 0.28s ease;
}

.an-cell__image,
.an-cell__pending {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-cell__pending {
  display: grid;
  place-items: center;
  font-size: 0.65rem;
  padding: 4px;
  text-align: center;
}

.an-cell--selected .an-cell__image,
.an-cell--selected .an-cell__pending {
  transform: scale(0.86);
  border-radius: 8px;
}

.an-cell__check {
  position: absolute;
  top: 4px;
  right: 4px;
  color: white;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
}

.an-cell--selected .an-cell__check {
  animation: an-bounce 0.28s ease;
}
</style>
