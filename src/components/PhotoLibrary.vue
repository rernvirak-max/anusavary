<template>
  <div
    class="an-library"
    @touchstart.passive="onTouchStart"
    @touchmove.passive="onTouchMove"
    @touchend="onTouchEnd"
  >
    <div v-if="refreshing || pullDistance > 8" class="an-library__refresh">
      {{ refreshing ? 'Refreshing…' : 'Pull to refresh' }}
    </div>

    <div class="an-library__toolbar">
      <div class="an-density" role="tablist" aria-label="Grid density">
        <button
          v-for="option in densityOptions"
          :key="option.value"
          type="button"
          class="an-density__btn"
          :class="{ 'an-density__btn--on': gallery.density === option.value }"
          @click="gallery.density = option.value"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <PhotoGridSkeleton v-if="loading" :columns="columns" />
    <AppEmptyState
      v-else-if="error"
      icon="cloud_off"
      title="Photos could not be loaded"
      :body="error"
    >
      <template #actions>
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Try again"
          @click="$emit('refresh')"
        />
      </template>
    </AppEmptyState>
    <AppEmptyState
      v-else-if="photos.length === 0"
      :title="emptyTitle"
      :body="emptyBody"
    >
      <template #actions>
        <slot name="empty-actions" />
      </template>
    </AppEmptyState>

    <div v-else class="an-library__body">
      <section
        v-for="group in groups"
        :key="group.key"
        class="an-library__group"
      >
        <h2 class="an-library__header">{{ group.label }}</h2>
        <div class="an-dense-grid" :class="`an-dense-grid--${gallery.density}`">
          <PhotoCell
            v-for="photo in visiblePhotos(group.photos)"
            :key="photoId(photo)"
            :src="photoThumb(photo)"
            :label="photo.caption || photo.original_name || 'Photo'"
            :selecting="gallery.selecting"
            :selected="gallery.isSelected(photo)"
            @open="onOpen(photo)"
            @longpress="gallery.startSelect(photo)"
            @dragenter="onDragEnter(photo)"
          />
        </div>
      </section>

      <aside
        class="an-scrubber"
        @pointerdown="onScrubStart"
        @pointermove="onScrubMove"
        @pointerup="scrubbing = false"
      >
        <span v-if="scrubLabel" class="an-scrubber__label">{{
          scrubLabel
        }}</span>
      </aside>
    </div>

    <div v-if="gallery.selecting" class="an-selectbar">
      <div class="an-selectbar__top">
        <button
          type="button"
          class="an-selectbar__close"
          @click="gallery.clearSelect()"
        >
          Cancel
        </button>
        <strong>{{ gallery.selectedCount }} selected</strong>
      </div>
      <div class="an-selectbar__actions">
        <button type="button" @click="notifySoon('Add to album')">Album</button>
        <button type="button" @click="notifySoon('Share')">Share</button>
        <button type="button" @click="notifySoon('Download')">Download</button>
        <button type="button" @click="notifySoon('Delete')">Delete</button>
      </div>
    </div>

    <PhotoViewer v-if="gallery.viewerOpen" />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import AppEmptyState from '@/components/AppEmptyState.vue'
import PhotoCell from '@/components/PhotoCell.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoViewer from '@/components/PhotoViewer.vue'
import { useGalleryStore } from '@/stores/gallery'
import {
  columnsForDensity,
  groupPhotos,
  photoId,
  photoThumb
} from '@/utils/photos'

const props = defineProps({
  photos: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  emptyTitle: { type: String, default: 'No photos yet' },
  emptyBody: {
    type: String,
    default:
      'Photos you can see will appear here in a dense grid, grouped by date.'
  }
})

const emit = defineEmits(['refresh'])

const $q = useQuasar()
const gallery = useGalleryStore()
const refreshing = ref(false)
const pullDistance = ref(0)
const scrubbing = ref(false)
const scrubLabel = ref('')
const renderLimit = ref(80)
let touchStartY = 0
let pinchStart = 0

const densityOptions = [
  { label: 'Years', value: 'years' },
  { label: 'Months', value: 'months' },
  { label: 'Days', value: 'days' }
]

const columns = computed(() =>
  columnsForDensity(gallery.density, $q.screen.width)
)
const groups = computed(() => groupPhotos(props.photos, gallery.density))

watch(
  () => props.photos,
  photos => {
    gallery.setPhotos(photos)
    renderLimit.value = 80
  },
  { immediate: true }
)

function visiblePhotos(list) {
  return list.slice(0, renderLimit.value)
}

function onOpen(photo) {
  if (gallery.selecting) {
    gallery.toggleSelect(photo)
    return
  }
  gallery.setPhotos(props.photos)
  gallery.openViewer(photo)
}

function onDragEnter(photo) {
  if (gallery.selecting) gallery.selectId(gallery.photoKey(photo))
}

function notifySoon(action) {
  $q.notify({
    message: `${action} will use the archive API when that slice is wired.`,
    color: 'dark'
  })
}

function onTouchStart(event) {
  if (event.touches.length === 2) {
    pinchStart = pinchDistance(event)
    return
  }
  touchStartY = event.touches[0].clientY
}

function onTouchMove(event) {
  if (event.touches.length === 2 && pinchStart) {
    const next = pinchDistance(event)
    if (next - pinchStart > 40) bumpDensity(1)
    if (pinchStart - next > 40) bumpDensity(-1)
    pinchStart = next
    return
  }
  if (window.scrollY > 0 || gallery.selecting) return
  pullDistance.value = Math.max(0, event.touches[0].clientY - touchStartY)
}

async function onTouchEnd() {
  if (pullDistance.value > 64) {
    refreshing.value = true
    emit('refresh')
    window.setTimeout(() => {
      refreshing.value = false
    }, 600)
  }
  pullDistance.value = 0
  pinchStart = 0
}

function pinchDistance(event) {
  const [a, b] = event.touches
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}

function bumpDensity(direction) {
  const order = ['years', 'months', 'days']
  const index = order.indexOf(gallery.density)
  const next = order[Math.min(order.length - 1, Math.max(0, index + direction))]
  gallery.density = next
}

function onScrubStart(event) {
  scrubbing.value = true
  onScrubMove(event)
}

function onScrubMove(event) {
  if (!scrubbing.value || !groups.value.length) return
  const rect = event.currentTarget.getBoundingClientRect()
  const ratio = Math.min(
    1,
    Math.max(0, (event.clientY - rect.top) / rect.height)
  )
  const index = Math.round(ratio * (groups.value.length - 1))
  const group = groups.value[index]
  scrubLabel.value = group?.label || ''
  const headers = document.querySelectorAll('.an-library__header')
  headers[index]?.scrollIntoView({ block: 'start' })
}

function onScroll() {
  if (window.innerHeight + window.scrollY > document.body.offsetHeight - 800) {
    renderLimit.value += 40
  }
}

onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<style scoped>
.an-library {
  position: relative;
  min-height: 60vh;
}

.an-library__refresh {
  text-align: center;
  padding: 8px;
  color: var(--an-muted);
  font-size: 0.85rem;
}

.an-library__toolbar {
  padding: 4px 12px 8px;
}

.an-density {
  display: flex;
  gap: 6px;
}

.an-density__btn {
  border: 0;
  background: transparent;
  color: var(--an-muted);
  min-height: 36px;
  padding: 0 10px;
  border-radius: 999px;
}

.an-density__btn--on {
  background: color-mix(in srgb, var(--an-terracotta) 16%, transparent);
  color: var(--an-terracotta);
  font-weight: 600;
}

.an-library__header {
  position: sticky;
  top: var(--an-topbar);
  z-index: 2;
  margin: 0;
  padding: 10px 12px 8px;
  background: color-mix(in srgb, var(--an-paper) 92%, transparent);
  font-size: 0.95rem;
}

.an-dense-grid {
  display: grid;
  gap: 2px;
}

.an-dense-grid--days {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.an-dense-grid--months {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.an-dense-grid--years {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (min-width: 820px) {
  .an-dense-grid--days {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .an-dense-grid--months {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .an-dense-grid--years {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1440px) {
  .an-dense-grid--days {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }

  .an-dense-grid--months {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .an-dense-grid--years {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.an-scrubber {
  position: fixed;
  top: 30%;
  right: 0;
  width: 18px;
  height: 40%;
  z-index: 5;
}

.an-scrubber__label {
  position: absolute;
  right: 22px;
  top: 40%;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--an-ink);
  color: var(--an-paper);
  white-space: nowrap;
  font-size: 0.8rem;
}

.an-selectbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3000;
  display: grid;
  gap: 8px;
  padding: 10px 12px calc(10px + var(--an-safe-bottom));
  background: var(--an-surface);
  border-top: 1px solid var(--an-line);
}

.an-selectbar__actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.an-selectbar__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.an-selectbar button {
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--an-ink);
}

@media (min-width: 1024px) {
  .an-selectbar {
    left: 92px;
  }
}
</style>
