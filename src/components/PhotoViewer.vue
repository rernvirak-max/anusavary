<template>
  <Teleport to="body">
    <div
      class="an-viewer"
      :class="{
        'an-viewer--desktop': isDesktop,
        'an-viewer--info': infoOpen,
        'an-viewer--ready': ready,
        'an-viewer--closing': closing
      }"
      :style="viewerStyle"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      @click="toggleOverlay"
      @touchstart.passive="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @wheel.prevent="onWheel"
    >
      <div v-if="overlay" class="an-viewer__top">
        <button type="button" aria-label="Close" @click.stop="requestClose">
          <q-icon name="close" />
        </button>
        <span>{{ dateLabel }}</span>
        <button
          type="button"
          aria-label="Photo details"
          @click.stop="infoOpen = !infoOpen"
        >
          <q-icon name="info" />
        </button>
      </div>

      <div class="an-viewer__bleed" aria-hidden="true" />
      <div
        class="an-viewer__stage"
        :style="{
          transform: `translate3d(${dragX}px, ${dragY}px, 0) scale(${
            scale * dismissScale
          })`,
          opacity: dismissOpacity
        }"
        @dblclick.prevent="toggleZoom"
      >
        <img
          v-if="thumbSrc && !webLoaded"
          class="an-viewer__thumb"
          :src="thumbSrc"
          alt=""
          aria-hidden="true"
        />
        <img
          v-if="webSrc"
          class="an-viewer__image"
          :class="{ 'an-viewer__image--ready': webLoaded }"
          :src="webSrc"
          :alt="photo?.caption || photo?.original_name || 'Photo'"
          draggable="false"
          @load="webLoaded = true"
        />
        <p v-else class="an-viewer__missing">
          The web-size image will appear here after processing.
        </p>
      </div>

      <div v-if="overlay" class="an-viewer__bar" @click.stop>
        <button
          v-if="canNativeShare || canShare"
          type="button"
          @click="onShare"
        >
          <q-icon name="ios_share" />
          <span>Share</span>
        </button>
        <button type="button" @click="gallery.toggleFavorite(photo)">
          <q-icon
            :name="gallery.isFavorite(photo) ? 'favorite' : 'favorite_border'"
          />
          <span>Favorite</span>
        </button>
        <button type="button" @click="infoOpen = true">
          <q-icon name="info" />
          <span>Info</span>
        </button>
        <a
          v-if="auth.canDownload"
          :href="originalHref"
          target="_blank"
          rel="noreferrer"
        >
          <q-icon name="download" />
          <span>Download</span>
        </a>
        <button v-if="auth.canModerate" type="button" @click="hide">
          <q-icon name="visibility_off" />
          <span>Hide</span>
        </button>
        <button v-if="canDelete" type="button" @click="remove">
          <q-icon name="delete" />
          <span>Delete</span>
        </button>
      </div>

      <section v-if="infoOpen" class="an-viewer__info" @click.stop>
        <button
          type="button"
          class="an-viewer__handle"
          aria-label="Close details"
          @click="infoOpen = false"
        />
        <h2>Details</h2>
        <div class="an-viewer__group">
          <p class="an-viewer__date">
            <strong>Date</strong> {{ dateLabel }}
            <span v-if="sourceLabel" class="an-viewer__badge">{{
              sourceLabel
            }}</span>
          </p>
          <p>
            <strong>Visibility</strong>
            <span class="an-viewer__badge">{{
              visibilityLabel(photo?.visibility)
            }}</span>
          </p>
          <p>
            <strong>Album</strong>
            {{ albumLabel }}
          </p>
          <p>
            <strong>Place</strong>
            {{ photo?.place?.name || photo?.place_name || 'No place yet' }}
          </p>
          <p><strong>People</strong> {{ peopleLabel }}</p>
          <p>
            <strong>Uploader</strong>
            {{ photo?.uploader_name || photo?.owner_name || 'Unknown' }}
          </p>
          <p>
            <strong>Original</strong>
            {{ photo?.original_name || 'File name will appear here' }}
            <span v-if="photo?.mime_type"> · {{ photo.mime_type }}</span>
            <span v-if="sizeLabel"> · {{ sizeLabel }}</span>
            <span v-if="dimensionsLabel"> · {{ dimensionsLabel }}</span>
          </p>
        </div>
        <button
          v-if="canEdit && !editing"
          type="button"
          class="an-viewer__edit"
          @click="startEdit"
        >
          Edit
        </button>
        <template v-if="editing">
          <label class="an-viewer__field">
            Caption
            <textarea
              v-model="captionDraft"
              rows="2"
              maxlength="255"
              @input="grow"
            />
          </label>
          <label class="an-viewer__field">
            Story
            <textarea
              v-model="storyDraft"
              rows="3"
              maxlength="10000"
              @input="grow"
            />
          </label>
          <div class="an-viewer__edit-actions">
            <button type="button" @click="dateOpen = true">Set date</button>
            <button type="button" @click="cancelEdit">Cancel</button>
            <button type="button" @click="saveEdit">Save</button>
          </div>
          <p v-if="saveError" class="an-viewer__error">{{ saveError }}</p>
        </template>
        <template v-else>
          <p class="an-muted">{{ photo?.caption || 'No caption yet' }}</p>
          <p class="an-muted">{{
            photo?.story || 'A longer story can be written here.'
          }}</p>
        </template>
      </section>

      <DatePickerSheet
        :open="dateOpen"
        :photo="photo"
        @close="dateOpen = false"
        @save="saveDate"
      />
      <ShareSheet
        :open="shareOpen"
        :photos="photo ? [photo] : []"
        @close="shareOpen = false"
        @saved="onShared"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import DatePickerSheet from '@/components/DatePickerSheet.vue'
import ShareSheet from '@/components/ShareSheet.vue'
import { apiBaseUrl, apiErrorMessage, ensureCsrf } from '@/services/api'
import { updatePhoto } from '@/services/photos'
import { visibilityLabel } from '@/services/sharing'
import {
  adminTrashPhoto,
  hidePhoto,
  restorePhoto,
  trashPhoto
} from '@/services/trash'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'
import { formatBytes, toast, toastError } from '@/utils/notify'
import {
  dateOptimistic,
  datePayload,
  dateSourceLabel,
  photoDateLabel,
  photoId,
  photoThumb,
  photoWeb
} from '@/utils/photos'

const $q = useQuasar()
const auth = useAuthStore()
const gallery = useGalleryStore()
const overlay = ref(true)
const infoOpen = ref(false)
const editing = ref(false)
const dateOpen = ref(false)
const shareOpen = ref(false)
const captionDraft = ref('')
const storyDraft = ref('')
const saveError = ref('')
const scale = ref(1)
const dragX = ref(0)
const dragY = ref(0)
const ready = ref(false)
const closing = ref(false)
const webLoaded = ref(false)
const dismissScale = ref(1)
const dismissOpacity = ref(1)
let startX = 0
let startY = 0
let pinchStart = 0
let moved = false
let closeTimer = 0

const photo = computed(() => gallery.viewerPhoto)
const webSrc = computed(() => photoWeb(photo.value))
const thumbSrc = computed(() => photoThumb(photo.value))
const dateLabel = computed(() => photoDateLabel(photo.value || {}))
const sourceLabel = computed(() => dateSourceLabel(photo.value || {}))
const sizeLabel = computed(() => formatBytes(photo.value?.size_bytes))
const dimensionsLabel = computed(() => {
  const width = Number(photo.value?.width)
  const height = Number(photo.value?.height)
  if (!width || !height) return ''
  return `${width}×${height}`
})
const albumLabel = computed(() => {
  const fromContext = gallery.viewerContext?.albumName
  if (fromContext) return fromContext
  const albums = photo.value?.albums
  if (Array.isArray(albums) && albums.length) {
    return albums
      .map(item => item.name || item.title)
      .filter(Boolean)
      .join(', ')
  }
  return 'Not listed on this photo yet'
})
const canEdit = computed(() => {
  if (!auth.canUpload || !photo.value) return false
  if (auth.isAdmin) return true
  return String(photo.value.owner_id) === String(auth.user?.id)
})
const canShare = computed(() => canEdit.value && auth.canShare)
const canNativeShare = computed(
  () => typeof navigator !== 'undefined' && Boolean(navigator.share)
)
const canDelete = computed(
  () => (canEdit.value && auth.canDelete) || auth.canModerate
)
const peopleLabel = computed(() => {
  const people = photo.value?.people
  if (!Array.isArray(people) || people.length === 0)
    return 'No people tagged yet'
  return people.map(person => person.name).join(', ')
})
const originalHref = computed(
  () => `${apiBaseUrl}/api/photos/${photoId(photo.value)}/original?download=1`
)
const viewerStyle = computed(() => {
  const style = webSrc.value
    ? { '--an-bleed': `url("${webSrc.value}")` }
    : { '--an-bleed': 'none' }
  const origin = gallery.viewerOrigin
  if (origin?.width) {
    style['--an-origin-x'] = `${origin.x + origin.width / 2}px`
    style['--an-origin-y'] = `${origin.y + origin.height / 2}px`
  } else {
    style['--an-origin-x'] = '50%'
    style['--an-origin-y'] = '50%'
  }
  return style
})
const isDesktop = computed(() => $q.screen.width >= 1024)

function resetGestures() {
  scale.value = 1
  dragX.value = 0
  dragY.value = 0
  dismissScale.value = 1
  dismissOpacity.value = 1
  pinchStart = 0
  moved = false
  webLoaded.value = false
}

watch(
  () => gallery.viewerIndex,
  () => {
    resetGestures()
    infoOpen.value = false
    editing.value = false
  }
)

function onKey(event) {
  if (event.key === 'Escape') {
    if (infoOpen.value) infoOpen.value = false
    else requestClose()
  }
  if (event.key === 'ArrowRight') gallery.stepViewer(1)
  if (event.key === 'ArrowLeft') gallery.stepViewer(-1)
  if (event.key === 'i' || event.key === 'I') infoOpen.value = !infoOpen.value
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  requestAnimationFrame(() => {
    ready.value = true
  })
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(closeTimer)
})

function requestClose() {
  if (closing.value) return
  closing.value = true
  editing.value = false
  dateOpen.value = false
  closeTimer = window.setTimeout(() => {
    gallery.closeViewer()
  }, 180)
}

function startEdit() {
  captionDraft.value = photo.value?.caption || ''
  storyDraft.value = photo.value?.story || ''
  saveError.value = ''
  editing.value = true
}

function cancelEdit() {
  editing.value = false
  saveError.value = ''
}

function grow(event) {
  const field = event.target
  field.style.height = 'auto'
  field.style.height = `${field.scrollHeight}px`
}

async function persist(fields) {
  const current = photo.value
  if (!current) return
  const previous = { ...current }
  gallery.replacePhoto({ ...current, ...fields })
  try {
    await ensureCsrf()
    const saved = await updatePhoto(photoId(current), fields)
    if (saved) gallery.replacePhoto(saved)
    saveError.value = ''
  } catch (error) {
    gallery.replacePhoto(previous)
    saveError.value = apiErrorMessage(error, 'This photo could not be saved.')
    throw error
  }
}

async function saveEdit() {
  try {
    await persist({
      caption: captionDraft.value,
      story: storyDraft.value
    })
    editing.value = false
  } catch {
    // The previous caption and story are restored above.
  }
}

async function saveDate(draft) {
  const current = photo.value
  if (!current) return
  const previous = { ...current }
  gallery.replacePhoto({ ...current, ...dateOptimistic(draft) })
  try {
    await ensureCsrf()
    const saved = await updatePhoto(photoId(current), datePayload(draft))
    if (saved) gallery.replacePhoto(saved)
    saveError.value = ''
    dateOpen.value = false
  } catch (error) {
    gallery.replacePhoto(previous)
    saveError.value = apiErrorMessage(error, 'This photo could not be saved.')
    dateOpen.value = false
  }
}

function toggleOverlay() {
  if (infoOpen.value || moved) return
  overlay.value = !overlay.value
}

function toggleZoom(event) {
  if (scale.value > 1) {
    scale.value = 1
    dragX.value = 0
    dragY.value = 0
    return
  }
  scale.value = 2.4
  if (event?.clientX != null) {
    const cx = window.innerWidth / 2
    const cy = window.innerHeight / 2
    dragX.value = (cx - event.clientX) * 0.35
    dragY.value = (cy - event.clientY) * 0.35
  }
}

function onShared({ photos }) {
  for (const saved of photos || []) {
    if (saved) gallery.replacePhoto(saved)
  }
}

async function onShare() {
  if (canNativeShare.value && webSrc.value) {
    try {
      const response = await fetch(webSrc.value, { credentials: 'include' })
      const blob = await response.blob()
      const file = new File(
        [blob],
        photo.value?.original_name || 'anusavary-photo.jpg',
        { type: blob.type || 'image/jpeg' }
      )
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: photo.value?.caption || 'Anusavary photo'
        })
        return
      }
      await navigator.share({
        title: photo.value?.caption || 'Anusavary photo',
        text: dateLabel.value,
        url: window.location.href
      })
      return
    } catch (error) {
      if (error?.name === 'AbortError') return
    }
  }
  if (canShare.value) shareOpen.value = true
  else toast('Sharing is not available on this device.')
}

async function hide() {
  const current = photo.value
  if (!current) return
  try {
    await ensureCsrf()
    const hidden = await hidePhoto(current)
    if (hidden) gallery.replacePhoto(hidden)
    toast('Photo hidden.')
  } catch (error) {
    toastError(apiErrorMessage(error, 'The photo could not be hidden.'))
  }
}

async function remove() {
  const current = photo.value
  if (!current) return
  $q.dialog({
    title: 'Move to Trash?',
    message: 'You can restore it from Trash within 30 days.',
    cancel: { flat: true, label: 'Cancel', color: 'grey-7' },
    ok: { unelevated: true, label: 'Move to Trash', color: 'negative' },
    focus: 'cancel'
  }).onOk(async () => {
    try {
      await ensureCsrf()
      if (
        auth.canModerate &&
        String(current.owner_id) !== String(auth.user?.id)
      ) {
        await adminTrashPhoto(current)
      } else {
        await trashPhoto(current)
      }
      gallery.removePhotos([photoId(current)])
      toast('Moved to Trash', {
        actions: [
          {
            label: 'Undo',
            color: 'white',
            handler: async () => {
              await ensureCsrf()
              const restored = await restorePhoto(current)
              if (restored) gallery.setPhotos([restored, ...gallery.photos])
            }
          }
        ]
      })
      if (!gallery.photos.length) requestClose()
    } catch (error) {
      toastError(
        apiErrorMessage(error, 'The photo could not be moved to Trash.')
      )
    }
  })
}

function onTouchStart(event) {
  moved = false
  if (event.touches.length === 2) {
    pinchStart = pinchDistance(event)
    return
  }
  startX = event.touches[0].clientX
  startY = event.touches[0].clientY
}

function onTouchMove(event) {
  if (event.touches.length === 2 && pinchStart) {
    event.preventDefault()
    const next = pinchDistance(event)
    scale.value = Math.min(4, Math.max(1, scale.value * (next / pinchStart)))
    pinchStart = next
    moved = true
    return
  }
  if (!event.touches[0]) return
  const dx = event.touches[0].clientX - startX
  const dy = event.touches[0].clientY - startY
  if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true
  if (scale.value > 1) {
    event.preventDefault()
    dragX.value = dx
    dragY.value = dy
    return
  }
  dragX.value = dx
  dragY.value = dy
  if (dy > 0 && Math.abs(dy) > Math.abs(dx)) {
    dismissScale.value = Math.max(0.82, 1 - dy / 900)
    dismissOpacity.value = Math.max(0.35, 1 - dy / 420)
  } else {
    dismissScale.value = 1
    dismissOpacity.value = 1
  }
}

function onTouchEnd() {
  if (scale.value > 1) {
    pinchStart = 0
    return
  }
  if (dragY.value > 110 && Math.abs(dragX.value) < 90) {
    requestClose()
  } else if (dragY.value < -80) {
    infoOpen.value = true
  } else if (dragX.value < -70) {
    gallery.stepViewer(1)
  } else if (dragX.value > 70) {
    gallery.stepViewer(-1)
  }
  dragX.value = 0
  dragY.value = 0
  dismissScale.value = 1
  dismissOpacity.value = 1
  pinchStart = 0
}

function onWheel(event) {
  const next = scale.value + (event.deltaY < 0 ? 0.15 : -0.15)
  scale.value = Math.min(4, Math.max(1, next))
  if (scale.value === 1) {
    dragX.value = 0
    dragY.value = 0
  }
}

function pinchDistance(event) {
  const [a, b] = event.touches
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
</script>

<style scoped>
.an-viewer {
  position: fixed;
  inset: 0;
  z-index: 7000;
  background: #000;
  color: #fff;
  overflow: hidden;
  transform-origin: var(--an-origin-x) var(--an-origin-y);
  opacity: 0;
  transform: scale(0.92);
  transition:
    opacity 0.2s ease,
    transform 0.22s ease;
}

.an-viewer--ready {
  opacity: 1;
  transform: scale(1);
}

.an-viewer--closing {
  opacity: 0;
  transform: scale(0.94);
}

.an-viewer__bleed {
  position: absolute;
  inset: -40px;
  background-image: var(--an-bleed);
  background-size: cover;
  background-position: center;
  filter: blur(36px) saturate(1.1);
  opacity: 0.18;
  transform: scale(1.08);
}

.an-viewer__top,
.an-viewer__bar {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(8px + var(--an-safe-top)) 8px 8px;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.55), transparent);
}

.an-viewer__bar {
  top: auto;
  bottom: 0;
  padding: 12px 8px calc(12px + var(--an-safe-bottom));
  background: linear-gradient(to top, rgba(0, 0, 0, 0.78), transparent);
  overflow-x: auto;
}

.an-viewer__bar button,
.an-viewer__bar a,
.an-viewer__top button {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 56px;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: #fff;
  text-decoration: none;
  font-size: 0.7rem;
}

.an-viewer__stage {
  position: relative;
  z-index: 1;
  height: 100%;
  display: grid;
  place-items: center;
  transition:
    transform 0.12s ease,
    opacity 0.12s ease;
  will-change: transform, opacity;
  touch-action: none;
}

.an-viewer__image,
.an-viewer__thumb {
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}

.an-viewer__thumb {
  position: absolute;
  filter: blur(12px);
  transform: scale(1.04);
  opacity: 0.85;
}

.an-viewer__image {
  opacity: 0;
  transition: opacity 0.2s ease;
}

.an-viewer__image--ready {
  opacity: 1;
}

.an-viewer__missing {
  padding: 24px;
  text-align: center;
}

.an-viewer__info {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  max-height: 70%;
  overflow: auto;
  padding: 16px 16px calc(20px + var(--an-safe-bottom));
  background: #1c1c1e;
  border-radius: 12px 12px 0 0;
  box-shadow: 0 -16px 40px rgba(0, 0, 0, 0.35);
}

@media (min-width: 1024px) {
  .an-viewer--info .an-viewer__stage,
  .an-viewer--info .an-viewer__bar,
  .an-viewer--info .an-viewer__top {
    right: 360px;
  }

  .an-viewer__info {
    top: 0;
    left: auto;
    width: 360px;
    max-height: none;
    border-radius: 0;
    padding: 28px 22px;
  }

  .an-viewer__handle {
    display: none;
  }
}

.an-viewer__handle {
  display: block;
  width: 36px;
  height: 5px;
  margin: 0 auto 14px;
  border: 0;
  border-radius: 999px;
  background: #636366;
}

.an-viewer h2 {
  margin: 0 0 12px;
  font-size: 20px;
  font-weight: 700;
}

.an-viewer__group {
  overflow: hidden;
  border-radius: 12px;
  background: #2c2c2e;
}

.an-viewer__group p {
  margin: 0;
  padding: 12px 14px;
  border-bottom: 0.5px solid #3a3a3c;
}

.an-viewer__group p:last-child {
  border-bottom: 0;
}

.an-viewer__badge {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #3a3a3c;
  color: #fff;
  font-size: 0.72rem;
}

.an-viewer__edit,
.an-viewer__edit-actions button {
  min-height: 40px;
  margin-top: 8px;
  border: 0;
  background: transparent;
  color: #fff;
  font: inherit;
}

.an-viewer__field {
  display: grid;
  gap: 4px;
  margin-top: 10px;
  font-family: var(--an-font-body);
}

.an-viewer__field textarea {
  width: 100%;
  resize: none;
  overflow: hidden;
  padding: 8px 10px;
  border: 1px solid #5a5148;
  border-radius: 12px;
  background: #241e1a;
  color: #fff;
  font: inherit;
}

.an-viewer__error {
  color: #ff453a;
}
</style>
