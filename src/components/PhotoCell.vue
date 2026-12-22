<template>
  <button
    ref="root"
    type="button"
    class="an-cell"
    :class="{
      'an-cell--selected': selected,
      'an-cell--selecting': selecting,
      'an-cell--justified': justified
    }"
    :style="cellStyle"
    :aria-label="label"
    :aria-pressed="selecting ? selected : undefined"
    @click="onClick"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointerleave="onPointerUp"
    @pointerenter="onPointerEnter"
  >
    <img
      v-if="src && visible && !placeholder"
      class="an-cell__image"
      :src="src"
      :alt="label"
      loading="lazy"
    />
    <span v-else-if="placeholder" class="an-cell__pending">
      {{ placeholder }}
      <button
        v-if="canRetry"
        type="button"
        class="an-cell__retry"
        @click.stop="emit('retry')"
      >
        Retry
      </button>
    </span>
    <span v-else-if="!src" class="an-cell__pending">No preview yet</span>
    <span v-else class="an-skeleton an-cell__pending" />
    <span class="an-cell__shade" />
    <span
      class="an-cell__check"
      :class="{ 'an-cell__check--on': selecting || selected }"
      aria-hidden="true"
      @click.stop="onCheck"
    >
      <q-icon :name="selected ? 'check_circle' : 'radio_button_unchecked'" />
    </span>
  </button>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  label: { type: String, default: 'Photo' },
  selecting: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
  justified: { type: Boolean, default: false },
  widthPx: { type: Number, default: 0 },
  heightPx: { type: Number, default: 0 },
  placeholder: { type: String, default: '' },
  canRetry: { type: Boolean, default: false }
})

const emit = defineEmits(['open', 'longpress', 'dragenter', 'check', 'retry'])

const visible = ref(false)
const root = ref(null)
let pressTimer = 0
let longPressed = false
let observer

const cellStyle = computed(() => {
  if (!props.justified || !props.widthPx) return undefined
  return {
    width: `${props.widthPx}px`,
    height: `${props.heightPx}px`
  }
})

function onClick(event) {
  if (longPressed) {
    longPressed = false
    return
  }
  emit('open', event)
}

function onCheck(event) {
  emit('check', event)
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

.an-cell--justified {
  aspect-ratio: auto;
  flex: 0 0 auto;
}

.an-cell__image,
.an-cell__pending {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s ease;
}

.an-cell__pending {
  display: grid;
  place-items: center;
  gap: 6px;
  font-size: 0.65rem;
  padding: 4px;
  text-align: center;
}

.an-cell__retry {
  min-height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background: var(--an-terracotta);
  color: white;
  font: inherit;
}

.an-cell__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 55%, rgba(20, 14, 10, 0.28));
  opacity: 0;
  transition: opacity 0.2s ease;
}

.an-cell__check {
  position: absolute;
  top: 6px;
  left: 6px;
  color: white;
  opacity: 0;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
}

@media (hover: hover) {
  .an-cell:hover .an-cell__image {
    transform: scale(1.04);
  }

  .an-cell:hover .an-cell__shade,
  .an-cell:hover .an-cell__check {
    opacity: 1;
  }
}

.an-cell--selecting .an-cell__check,
.an-cell__check--on {
  opacity: 1;
}

.an-cell--selected .an-cell__image,
.an-cell--selected .an-cell__pending {
  transform: scale(0.9);
  border-radius: 8px;
}

.an-cell--selected .an-cell__check {
  animation: an-bounce 0.28s ease;
}
</style>
