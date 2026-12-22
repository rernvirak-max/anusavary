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

    <section v-if="showMemories && !loading" class="an-memories">
      <div class="an-memories__head">
        <h2 class="an-display">Memories</h2>
        <p class="an-muted">On this day and recent months</p>
      </div>
      <div v-if="memories.length" class="an-memories__row">
        <button
          v-for="card in memories"
          :key="card.id"
          type="button"
          class="an-memory"
          @click="card.photo && onOpen(card.photo)"
        >
          <img
            v-if="photoThumb(card.photo)"
            :src="photoThumb(card.photo)"
            :alt="card.title"
          />
          <span v-else class="an-memory__empty">No preview yet</span>
          <span class="an-memory__meta">
            <strong>{{ card.title }}</strong>
            <small>{{ card.subtitle }}</small>
          </span>
        </button>
      </div>
      <AppEmptyState
        v-else
        title="No memories yet"
        body="When the archive has dated photos, On this day and monthly memories will appear here as large cards."
      />
    </section>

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
        <h2 class="an-library__header an-display">
          {{ group.label }}
          <small>{{ group.subtitle }}</small>
        </h2>
        <div v-if="isDesktop" class="an-justified">
          <div
            v-for="(row, rowIndex) in justifiedRows(group.photos)"
            :key="`${group.key}-${rowIndex}`"
            class="an-justified__row"
          >
            <PhotoCell
              v-for="item in row"
              :key="photoId(item.photo)"
              justified
              :width-px="item.width"
              :height-px="item.height"
              :src="photoThumb(item.photo)"
              :label="item.photo.caption || item.photo.original_name || 'Photo'"
              :selecting="gallery.selecting"
              :selected="gallery.isSelected(item.photo)"
              :placeholder="placeholderFor(item.photo)"
              :can-retry="canRetry(item.photo)"
              @open="event => onOpen(item.photo, event)"
              @check="event => onCheck(item.photo, event)"
              @longpress="gallery.startSelect(item.photo)"
              @dragenter="onDragEnter(item.photo)"
              @retry="emit('retry', item.photo)"
            />
          </div>
        </div>
        <div
          v-else
          class="an-dense-grid"
          :class="`an-dense-grid--${gallery.density}`"
        >
          <PhotoCell
            v-for="photo in visiblePhotos(group.photos)"
            :key="photoId(photo)"
            :src="photoThumb(photo)"
            :label="photo.caption || photo.original_name || 'Photo'"
            :selecting="gallery.selecting"
            :selected="gallery.isSelected(photo)"
            :placeholder="placeholderFor(photo)"
            :can-retry="canRetry(photo)"
            @open="event => onOpen(photo, event)"
            @check="event => onCheck(photo, event)"
            @longpress="gallery.startSelect(photo)"
            @dragenter="onDragEnter(photo)"
            @retry="emit('retry', photo)"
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
        <button v-if="auth.canUpload" type="button" @click="dateOpen = true">
          Set date
        </button>
        <button type="button" @click="notifySoon('Add to album')">Album</button>
        <button
          v-if="canShareSelection"
          type="button"
          @click="shareOpen = true"
        >
          Share
        </button>
        <button
          v-if="auth.canDownload"
          type="button"
          @click="downloadSelection"
        >
          Download
        </button>
        <button
          v-if="canDeleteSelection"
          type="button"
          @click="deleteSelection"
        >
          Delete
        </button>
      </div>
    </div>

    <PhotoViewer v-if="gallery.viewerOpen" />
    <DatePickerSheet
      :open="dateOpen"
      @close="dateOpen = false"
      @save="saveBulkDate"
    />
    <ShareSheet
      :open="shareOpen"
      :photos="selectedPhotos"
      @close="shareOpen = false"
      @saved="onShared"
    />
    <div v-if="bulkSummary" class="an-bulk-summary" role="status">
      <p>{{ bulkSummary }}</p>
      <button type="button" @click="bulkSummary = ''">Close</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import DatePickerSheet from '@/components/DatePickerSheet.vue'
import ShareSheet from '@/components/ShareSheet.vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import PhotoCell from '@/components/PhotoCell.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoViewer from '@/components/PhotoViewer.vue'
import { apiBaseUrl, apiErrorMessage, ensureCsrf } from '@/services/api'
import { bulkUpdatePhotos } from '@/services/photos'
import { restorePhoto, trashPhoto } from '@/services/trash'
import {
  getZipDownload,
  startZipDownload,
  zipTooLargeMessage
} from '@/services/downloads'
import { dateOptimistic, datePayload } from '@/utils/photos'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'
import {
  columnsForDensity,
  groupPhotos,
  justifyRows,
  memoryCards,
  photoId,
  photoNeedsPlaceholder,
  photoProcessing,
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
  },
  showMemories: { type: Boolean, default: false },
  summary: { type: Object, default: null }
})

const emit = defineEmits(['refresh', 'load-more', 'retry'])

const $q = useQuasar()
const auth = useAuthStore()
const gallery = useGalleryStore()
const refreshing = ref(false)
const pullDistance = ref(0)
const scrubbing = ref(false)
const scrubLabel = ref('')
const renderLimit = ref(80)
const dateOpen = ref(false)
const shareOpen = ref(false)
const bulkSummary = ref('')
let touchStartY = 0
let pinchStart = 0

const selectedPhotos = computed(() =>
  props.photos.filter(photo => gallery.isSelected(photo))
)

function ownsPhoto(photo) {
  return auth.isAdmin || String(photo?.owner_id) === String(auth.user?.id)
}

const canShareSelection = computed(
  () =>
    auth.canShare &&
    selectedPhotos.value.length > 0 &&
    selectedPhotos.value.every(ownsPhoto)
)

const canDeleteSelection = computed(
  () =>
    auth.canDelete &&
    selectedPhotos.value.length > 0 &&
    selectedPhotos.value.every(ownsPhoto)
)

const densityOptions = [
  { label: 'Years', value: 'years' },
  { label: 'Months', value: 'months' },
  { label: 'Days', value: 'days' }
]

const columns = computed(() =>
  columnsForDensity(gallery.density, $q.screen.width)
)
const groups = computed(() => {
  const rows = groupPhotos(props.photos, gallery.density)
  if (!props.summary) return rows
  return rows.map(group => {
    const year = props.summary.years?.find(
      item => String(item.year) === String(group.key)
    )
    const count =
      group.key === 'Undated'
        ? props.summary.undated
        : year?.count || group.count
    return {
      ...group,
      count,
      subtitle: [
        group.places?.size ? [...group.places].slice(0, 2).join(', ') : '',
        count === 1 ? '1 photo' : `${count} photos`
      ]
        .filter(Boolean)
        .join(' · ')
    }
  })
})
const memories = computed(() => memoryCards(props.photos))
const isDesktop = computed(() => $q.screen.width >= 1024)
const gridWidth = ref(960)
let lastIndex = -1
let dragSelecting = false

watch(
  () => props.photos,
  photos => {
    gallery.setPhotos(photos)
    renderLimit.value = 80
    measureGrid()
  },
  { immediate: true }
)

function visiblePhotos(list) {
  return list.slice(0, renderLimit.value)
}

function photoIndex(photo) {
  return props.photos.findIndex(
    item => gallery.photoKey(item) === gallery.photoKey(photo)
  )
}

function selectRange(photo) {
  const end = photoIndex(photo)
  if (lastIndex < 0 || end < 0) {
    gallery.startSelect(photo)
    lastIndex = end
    return
  }
  const [from, to] = lastIndex < end ? [lastIndex, end] : [end, lastIndex]
  gallery.selecting = true
  for (let i = from; i <= to; i += 1) {
    gallery.selectId(gallery.photoKey(props.photos[i]))
  }
}

function onOpen(photo, event) {
  if (event?.shiftKey) {
    selectRange(photo)
    return
  }
  if (gallery.selecting) {
    gallery.toggleSelect(photo)
    lastIndex = photoIndex(photo)
    return
  }
  gallery.setPhotos(props.photos)
  gallery.openViewer(photo)
}

function onCheck(photo, event) {
  event?.preventDefault()
  if (event?.shiftKey) {
    selectRange(photo)
    return
  }
  if (!gallery.selecting) gallery.startSelect(photo)
  else gallery.toggleSelect(photo)
  lastIndex = photoIndex(photo)
}

function onDragEnter(photo) {
  if (gallery.selecting || dragSelecting) {
    gallery.selecting = true
    gallery.selectId(gallery.photoKey(photo))
  }
}

function justifiedRows(photos) {
  return justifyRows(visiblePhotos(photos), gridWidth.value)
}

async function saveBulkDate(draft) {
  dateOpen.value = false
  const ids = [...gallery.selectedIds]
  const fields = datePayload(draft)
  const optimistic = dateOptimistic(draft)
  for (const id of ids) {
    const current = props.photos.find(
      photo => String(photo.uuid || photo.id) === id
    )
    if (current) gallery.replacePhoto({ ...current, ...optimistic })
  }
  try {
    await ensureCsrf()
    const results = await bulkUpdatePhotos(ids, fields)
    for (const row of results) {
      if (row.photo) gallery.replacePhoto(row.photo)
    }
    const updated = results.filter(row => row.status === 'updated').length
    const forbidden = results.filter(row => row.status === 'forbidden').length
    const missing = results.filter(row => row.status === 'not_found').length
    const parts = [`Set date on ${updated} photo${updated === 1 ? '' : 's'}`]
    if (forbidden) {
      parts.push(
        `${forbidden} could not be edited because you do not own ${forbidden === 1 ? 'it' : 'them'}`
      )
    }
    if (missing) {
      parts.push(`${missing} ${missing === 1 ? 'was' : 'were'} not found`)
    }
    bulkSummary.value = `${parts.join('. ')}.`
    gallery.clearSelect()
    emit('refresh')
  } catch (error) {
    bulkSummary.value = apiErrorMessage(
      error,
      'The date could not be set on the selected photos.'
    )
    emit('refresh')
  }
}

function onShared({ photos }) {
  for (const saved of photos || []) {
    if (saved) gallery.replacePhoto(saved)
  }
  gallery.clearSelect()
  emit('refresh')
}

async function deleteSelection() {
  const photos = [...selectedPhotos.value]
  const ids = photos.map(photo => photoId(photo))
  try {
    await ensureCsrf()
    for (const photo of photos) {
      await trashPhoto(photo)
    }
    gallery.removePhotos(ids)
    emit('refresh')
    $q.notify({
      message:
        photos.length === 1
          ? 'Moved to Trash'
          : `${photos.length} photos moved to Trash`,
      color: 'dark',
      actions: [
        {
          label: 'Undo',
          color: 'white',
          handler: async () => {
            await ensureCsrf()
            for (const photo of photos) {
              await restorePhoto(photo)
            }
            emit('refresh')
          }
        }
      ]
    })
  } catch (error) {
    $q.notify({
      message: apiErrorMessage(
        error,
        'The photos could not be moved to Trash.'
      ),
      color: 'dark'
    })
    emit('refresh')
  }
}

async function downloadSelection() {
  const ids = selectedPhotos.value.map(photo => photoId(photo))
  if (!ids.length) return
  const notice = $q.notify({
    message: 'Preparing download…',
    color: 'dark',
    timeout: 0
  })
  try {
    await ensureCsrf()
    const started = await startZipDownload(ids)
    const id = started?.id
    if (!id) throw new Error('Download could not be started.')
    let current = started
    while (current?.status !== 'ready') {
      if (current?.status === 'failed') {
        throw new Error(
          current.message || 'The download could not be prepared.'
        )
      }
      await new Promise(resolve => window.setTimeout(resolve, 2000))
      current = await getZipDownload(id)
      const skipped = Number(current?.skipped || current?.skipped_count || 0)
      notice({
        message: skipped
          ? `Preparing download… ${skipped} skipped`
          : 'Preparing download…'
      })
    }
    const skipped = Number(current?.skipped || current?.skipped_count || 0)
    notice({
      message: skipped
        ? `Download ready. ${skipped} photo${skipped === 1 ? '' : 's'} skipped.`
        : 'Download ready.',
      timeout: 2500
    })
    if (current.download_url) {
      const href = String(current.download_url).startsWith('http')
        ? current.download_url
        : `${apiBaseUrl}${current.download_url}`
      window.open(href, '_blank')
    }
  } catch (error) {
    notice({
      message:
        zipTooLargeMessage(error) ||
        apiErrorMessage(error, 'The download could not be prepared.'),
      timeout: 4000
    })
  }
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

function placeholderFor(photo) {
  if (!photoNeedsPlaceholder(photo)) return ''
  const status = photoProcessing(photo)
  if (status === 'failed') return 'Processing failed'
  if (status === 'processing') return 'Processing'
  return 'Waiting to process'
}

function canRetry(photo) {
  if (photoProcessing(photo) !== 'failed') return false
  if (auth.isAdmin) return true
  const owner = photo.owner_id ?? photo.uploaded_by
  return owner != null && String(owner) === String(auth.user?.id)
}

function onScroll() {
  if (window.innerHeight + window.scrollY > document.body.offsetHeight - 800) {
    renderLimit.value += 40
    emit('load-more')
  }
}

function measureGrid() {
  const node = document.querySelector('.an-library__body')
  if (node) gridWidth.value = Math.max(320, node.clientWidth - 8)
}

function onPointerDown() {
  dragSelecting = true
}

function onPointerUp() {
  dragSelecting = false
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', measureGrid)
  window.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointerup', onPointerUp)
  measureGrid()
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', measureGrid)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('pointerup', onPointerUp)
})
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

.an-memories {
  padding: 8px 0 4px;
}

.an-memories__head {
  padding: 0 16px 10px;
}

.an-memories__head h2 {
  margin: 0;
  font-size: 1.45rem;
}

.an-memories__head p {
  margin: 2px 0 0;
}

.an-memories__row {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding: 0 16px 12px;
  scroll-snap-type: x mandatory;
}

.an-memory {
  position: relative;
  flex: 0 0 168px;
  height: 220px;
  padding: 0;
  border: 0;
  border-radius: 22px;
  overflow: hidden;
  background: color-mix(in srgb, var(--an-line) 55%, var(--an-paper));
  scroll-snap-align: start;
  color: white;
  text-align: left;
}

.an-memory img,
.an-memory__empty {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-memory__empty {
  display: grid;
  place-items: center;
  color: var(--an-muted);
}

.an-memory__meta {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  gap: 2px;
  padding: 28px 12px 12px;
  background: linear-gradient(transparent, rgba(20, 14, 10, 0.72));
}

.an-library__header {
  position: sticky;
  top: var(--an-topbar);
  z-index: 2;
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 14px 16px 10px;
  background: color-mix(in srgb, var(--an-paper) 92%, transparent);
  font-size: 1.35rem;
}

.an-library__header small {
  font-family: var(--an-font-body);
  font-size: 0.82rem;
  font-weight: 400;
  color: var(--an-muted);
}

.an-dense-grid {
  padding: 0 4px;
  transition: gap 0.2s ease;
}

.an-justified {
  display: grid;
  gap: 4px;
  padding: 0 8px 12px;
}

.an-justified__row {
  display: flex;
  gap: 4px;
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

.an-selectbar__actions {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.an-bulk-summary {
  position: fixed;
  left: 16px;
  right: 16px;
  bottom: calc(var(--an-tabbar) + 12px);
  z-index: 3200;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--an-ink);
  color: var(--an-paper);
}

@media (min-width: 1024px) {
  .an-selectbar {
    left: 92px;
  }
}
</style>
