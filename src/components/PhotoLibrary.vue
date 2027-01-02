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

    <section v-if="false && showMemories && !loading" class="an-memories">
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

    <PhotoGridSkeleton v-if="loading" :columns="columns" />
    <AppEmptyState
      v-else-if="!online"
      icon="wifi_off"
      title="You’re offline"
      body="Reconnect to load photos from the archive. Cached pages may still open."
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
      <div
        v-if="gallery.density === 'years' || gallery.density === 'months'"
        class="an-cover-grid"
        :style="{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`
        }"
      >
        <button
          v-for="group in groups"
          :key="group.key"
          type="button"
          class="an-cover"
          @click="group.cover && onOpen(group.cover)"
        >
          <img
            v-if="group.cover && photoThumb(group.cover)"
            :src="photoThumb(group.cover)"
            :alt="group.label"
          />
          <span v-else class="an-cover__empty">{{ group.label }}</span>
          <strong>{{ group.label }}</strong>
        </button>
      </div>
      <div
        v-else
        class="an-dense-grid"
        :style="{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`
        }"
      >
        <template v-for="group in visibleGroups" :key="group.key">
          <h2
            v-if="showDateHeaders"
            class="an-library__header"
            :style="{ gridColumn: '1 / -1' }"
          >
            {{ group.label }}
          </h2>
          <PhotoCell
            v-for="photo in group.photos"
            :key="photoId(photo)"
            :src="photoThumb(photo)"
            :label="photo.caption || photo.original_name || 'Photo'"
            :around="
              Boolean(photo.date_approximate) ||
              photo.date_precision === 'circa'
            "
            :duration="durationFor(photo)"
            :selecting="gallery.selecting"
            :selected="gallery.isSelected(photo)"
            :placeholder="placeholderFor(photo)"
            :can-retry="canRetry(photo)"
            @open="event => onOpen(photo, event)"
            @check="event => onCheck(photo, event)"
            @longpress="gallery.startSelect(photo)"
            @dragstart="beginDragSelect"
            @dragenter="onDragEnter(photo)"
            @retry="emit('retry', photo)"
          />
        </template>
      </div>
      <p v-if="loadingMore" class="an-library__more">Loading more…</p>
      <p class="an-library__count">{{ librarySummaryLine(photos) }}</p>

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

    <div
      v-if="showDensity && !gallery.selecting && photos.length"
      class="an-density"
      role="tablist"
      aria-label="Grid density"
    >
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
        <button v-if="auth.canUpload" type="button" @click="albumOpen = true">
          Album
        </button>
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
          class="an-selectbar__danger"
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
    <AlbumPickerSheet
      :open="albumOpen"
      :photo-ids="gallery.selectedIds"
      @close="albumOpen = false"
      @saved="onAlbumSaved"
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
import AlbumPickerSheet from '@/components/AlbumPickerSheet.vue'
import DatePickerSheet from '@/components/DatePickerSheet.vue'
import ShareSheet from '@/components/ShareSheet.vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import PhotoCell from '@/components/PhotoCell.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoViewer from '@/components/PhotoViewer.vue'
import { useOnline } from '@/composables/useOnline'
import { apiBaseUrl, apiErrorMessage, ensureCsrf } from '@/services/api'
import {
  bulkTrashPhotos,
  bulkUpdatePhotos,
  isMissingEndpoint
} from '@/services/photos'
import {
  bulkTrashPhotosFallback,
  restorePhoto,
  trashPhoto
} from '@/services/trash'
import { formatDuration, isVideo } from '@/utils/media'
import {
  getZipDownload,
  startZipDownload,
  zipTooLargeMessage
} from '@/services/downloads'
import { dateOptimistic, datePayload } from '@/utils/photos'
import { toast, toastError } from '@/utils/notify'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'
import {
  columnsForDensity,
  groupPhotos,
  librarySummaryLine,
  memoryCards,
  photoId,
  photoNeedsPlaceholder,
  photoProcessing,
  photoThumb
} from '@/utils/photos'

const props = defineProps({
  photos: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  loadingMore: { type: Boolean, default: false },
  error: { type: String, default: '' },
  emptyTitle: { type: String, default: 'No photos yet' },
  emptyBody: {
    type: String,
    default:
      'Photos you can see will appear here in a dense grid, grouped by date.'
  },
  showMemories: { type: Boolean, default: false },
  showDensity: { type: Boolean, default: false },
  showDateHeaders: { type: Boolean, default: true },
  viewerContext: { type: Object, default: null },
  summary: { type: Object, default: null }
})

const emit = defineEmits(['refresh', 'load-more', 'retry'])

const $q = useQuasar()
const auth = useAuthStore()
const gallery = useGalleryStore()
const { online } = useOnline()
const refreshing = ref(false)
const pullDistance = ref(0)
const scrubbing = ref(false)
const scrubLabel = ref('')
const renderLimit = ref(96)
const dateOpen = ref(false)
const shareOpen = ref(false)
const albumOpen = ref(false)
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
  { label: 'Days', value: 'days' },
  { label: 'All', value: 'all' }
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
const visibleGroups = computed(() => {
  let remaining = renderLimit.value
  const out = []
  for (const group of groups.value) {
    if (remaining <= 0) break
    const photos = group.photos.slice(0, remaining)
    remaining -= photos.length
    out.push({ ...group, photos })
  }
  return out
})
let lastIndex = -1
let dragSelecting = false

watch(
  () => props.photos,
  photos => {
    gallery.setPhotos(photos)
    renderLimit.value = 96
  },
  { immediate: true }
)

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

function originFromEvent(event) {
  const node = event?.currentTarget
  if (!node?.getBoundingClientRect) return null
  const rect = node.getBoundingClientRect()
  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height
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
  gallery.openViewer(photo, originFromEvent(event), props.viewerContext)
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
  if (!dragSelecting || !gallery.selecting) return
  gallery.selectId(gallery.photoKey(photo))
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

function onAlbumSaved() {
  gallery.clearSelect()
  emit('refresh')
}

async function deleteSelection() {
  const photos = [...selectedPhotos.value]
  if (!photos.length) return
  $q.dialog({
    title:
      photos.length === 1
        ? 'Move this photo to Trash?'
        : `Move ${photos.length} photos to Trash?`,
    message: 'You can restore them from Trash within 30 days.',
    cancel: { flat: true, label: 'Cancel', color: 'grey-7' },
    ok: { unelevated: true, label: 'Move to Trash', color: 'negative' },
    focus: 'cancel'
  }).onOk(async () => {
    const ids = photos.map(photo => photoId(photo))
    try {
      await ensureCsrf()
      try {
        const results = await bulkTrashPhotos(ids)
        const okIds = results.filter(row => row.ok).map(row => row.id)
        gallery.removePhotos(okIds.length ? okIds : ids)
      } catch (error) {
        if (!isMissingEndpoint(error)) throw error
        await bulkTrashPhotosFallback(photos)
        gallery.removePhotos(ids)
      }
      emit('refresh')
      toast(
        photos.length === 1
          ? 'Moved to Trash'
          : `${photos.length} photos moved to Trash`,
        {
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
        }
      )
    } catch (error) {
      toastError(
        apiErrorMessage(error, 'The photos could not be moved to Trash.')
      )
      emit('refresh')
    }
  })
}

function durationFor(photo) {
  if (!isVideo(photo)) return ''
  return formatDuration(photo.duration)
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
    gallery.clearSelect()
  } catch (error) {
    notice({
      message:
        zipTooLargeMessage(error) ||
        apiErrorMessage(error, 'The download could not be prepared.'),
      timeout: 4000
    })
  }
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
  const order = ['years', 'months', 'days', 'all']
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

function onPointerUp() {
  dragSelecting = false
}

function beginDragSelect() {
  if (!gallery.selecting) return
  dragSelecting = true
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pointerup', onPointerUp)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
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

.an-density {
  position: fixed;
  left: 50%;
  bottom: calc(var(--an-tabbar) + 28px);
  z-index: 15;
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: var(--an-glass-strong);
  box-shadow: var(--an-shadow);
  backdrop-filter: var(--an-blur);
  transform: translateX(-50%);
}

.an-density__btn {
  border: 0;
  background: transparent;
  color: var(--an-ink);
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
}

.an-density__btn--on {
  background: #111;
  color: #fff;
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
  margin: 0;
  padding: 10px 12px 6px;
  background: color-mix(in srgb, var(--an-paper) 72%, transparent);
  backdrop-filter: blur(16px) saturate(1.4);
  font-size: 15px;
  font-weight: 700;
}

.an-dense-grid,
.an-cover-grid {
  display: grid;
  gap: 1px;
  padding: 0;
}

.an-cover-grid {
  gap: 12px;
  padding: 8px 12px 0;
}

.an-cover {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 24px;
  background: var(--an-fill);
  color: white;
  text-align: left;
  transition: transform 0.12s ease;
  box-shadow: var(--an-shadow-soft);
}

.an-cover:active {
  transform: scale(0.98);
}

.an-cover img,
.an-cover__empty {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-cover strong {
  position: absolute;
  left: 14px;
  bottom: 12px;
  font-size: 28px;
  font-weight: 700;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45);
}

.an-library__count,
.an-library__more {
  margin: 18px 16px 8px;
  color: var(--an-muted);
  font-size: 13px;
  text-align: center;
}

.an-library__more {
  margin-bottom: 0;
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
  left: 12px;
  right: 12px;
  bottom: calc(10px + var(--an-safe-bottom));
  z-index: 3000;
  display: grid;
  gap: 4px;
  padding: 10px 12px 12px;
  border-radius: 24px;
  background: var(--an-glass-strong);
  box-shadow: var(--an-shadow);
  backdrop-filter: var(--an-blur);
}

.an-selectbar__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 36px;
  padding: 0 4px;
}

.an-selectbar__top strong {
  font-size: 0.95rem;
}

.an-selectbar__actions {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
}

.an-selectbar button {
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  font-weight: 600;
  font-size: 0.84rem;
}

.an-selectbar__close {
  color: var(--an-muted);
}

.an-selectbar__actions button.an-selectbar__danger {
  color: var(--an-red);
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

@media (min-width: 820px) {
  .an-density {
    bottom: 16px;
  }
}
</style>
