<template>
  <button
    ref="root"
    type="button"
    class="an-cell"
    :class="{
      'an-cell--selected': selected,
      'an-cell--selecting': selecting,
      'an-cell--justified': justified,
      'an-cell--loaded': loaded
    }"
    :style="cellStyle"
    :aria-label="label"
    :aria-pressed="selecting ? selected : undefined"
    @click="onClick"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointerleave="onPointerUp"
    @pointercancel="onPointerUp"
    @pointerenter="onPointerEnter"
  >
    <span
      v-if="src && visible"
      class="an-cell__blur"
      :style="blurStyle"
      aria-hidden="true"
    />
    <img
      v-if="src && visible && !placeholder"
      class="an-cell__image"
      :src="src"
      :alt="label"
      loading="lazy"
      decoding="async"
      @load="loaded = true"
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
    <span v-if="around" class="an-cell__around">around</span>
    <span v-if="duration" class="an-cell__duration">{{ duration }}</span>
    <span
      class="an-cell__check"
      :class="{
        'an-cell__check--on': selecting || selected,
        'an-cell__check--selected': selected
      }"
      aria-hidden="true"
      @click.stop="onCheck"
    >
      <q-icon v-if="selected" name="check" size="14px" />
    </span>
  </button>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  label: { type: String, default: 'Photo' },
  selecting: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
  justified: { type: Boolean, default: false },
  widthPx: { type: Number, default: 0 },
  heightPx: { type: Number, default: 0 },
  placeholder: { type: String, default: '' },
  canRetry: { type: Boolean, default: false },
  around: { type: Boolean, default: false },
  duration: { type: String, default: '' }
})

const emit = defineEmits([
  'open',
  'longpress',
  'dragenter',
  'dragstart',
  'check',
  'retry'
])

const visible = ref(false)
const loaded = ref(false)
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

const blurStyle = computed(() =>
  props.src
    ? {
        backgroundImage: `url("${props.src}")`
      }
    : undefined
)

watch(
  () => props.src,
  () => {
    loaded.value = false
  }
)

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

function onPointerDown(event) {
  longPressed = false
  if (props.selecting && event.button === 0) emit('dragstart')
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
    { rootMargin: '240px' }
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
  border-radius: 0;
  background: var(--an-fill);
  color: var(--an-muted);
  animation: an-fade-in 0.2s ease;
  transition: transform 0.12s ease;
  -webkit-tap-highlight-color: transparent;
}

.an-cell:active {
  transform: scale(0.97);
}

.an-cell--justified {
  aspect-ratio: auto;
  flex: 0 0 auto;
}

.an-cell__blur {
  position: absolute;
  inset: -8%;
  background-size: cover;
  background-position: center;
  filter: blur(18px) saturate(1.05);
  transform: scale(1.08);
  opacity: 0.55;
  transition: opacity 0.25s ease;
}

.an-cell--loaded .an-cell__blur {
  opacity: 0;
}

.an-cell__image,
.an-cell__pending {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition:
    transform 0.2s ease,
    opacity 0.25s ease;
}

.an-cell__image {
  position: relative;
  z-index: 1;
  opacity: 0;
}

.an-cell--loaded .an-cell__image {
  opacity: 1;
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
  background: var(--an-blue);
  color: white;
  font: inherit;
}

.an-cell__around,
.an-cell__duration {
  position: absolute;
  left: 6px;
  bottom: 6px;
  z-index: 2;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.45);
  color: white;
  font-size: 10px;
  font-weight: 600;
}

.an-cell__duration {
  left: auto;
  right: 6px;
  bottom: auto;
  top: 6px;
  font-variant-numeric: tabular-nums;
}

.an-cell__check {
  position: absolute;
  right: 6px;
  bottom: 6px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid white;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.18);
  color: white;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.an-cell:hover .an-cell__check,
.an-cell--selecting .an-cell__check,
.an-cell__check--on {
  opacity: 1;
}

.an-cell__check--selected {
  border-color: var(--an-blue);
  background: var(--an-blue);
}

.an-cell--selected .an-cell__image,
.an-cell--selected .an-cell__pending {
  transform: scale(0.92);
}

.an-cell--selected .an-cell__check {
  animation: an-bounce 0.28s ease;
}

@keyframes an-bounce {
  0% {
    transform: scale(0.7);
  }
  60% {
    transform: scale(1.12);
  }
  100% {
    transform: scale(1);
  }
}
</style>
