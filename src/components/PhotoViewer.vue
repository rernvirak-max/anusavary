<template>
  <div
    class="an-viewer"
    :class="{ 'an-viewer--desktop': isDesktop, 'an-viewer--info': infoOpen }"
    :style="bleedStyle"
    @click="toggleOverlay"
    @touchstart.passive="onTouchStart"
    @touchmove.prevent="onTouchMove"
    @touchend="onTouchEnd"
    @dblclick.prevent="toggleZoom"
  >
    <div v-if="overlay" class="an-viewer__top">
      <button type="button" aria-label="Close" @click.stop="close">
        <q-icon name="close" />
      </button>
      <span>{{ dateLabel }}</span>
      <span />
    </div>

    <div class="an-viewer__bleed" aria-hidden="true" />
    <div
      class="an-viewer__stage"
      :style="{
        transform: `translate(${dragX}px, ${dragY}px) scale(${scale})`
      }"
    >
      <img
        v-if="webSrc"
        :src="webSrc"
        :alt="photo?.caption || photo?.original_name || 'Photo'"
      />
      <p v-else class="an-viewer__missing">
        The web-size image will appear here after processing.
      </p>
    </div>

    <div v-if="overlay" class="an-viewer__bar" @click.stop>
      <button v-if="canShare" type="button" @click="shareOpen = true">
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
        <p
          ><strong>Place</strong>
          {{ photo?.place?.name || photo?.place_name || 'No place yet' }}</p
        >
        <p><strong>People</strong> {{ peopleLabel }}</p>
        <p
          ><strong>Uploader</strong>
          {{ photo?.uploader_name || photo?.owner_name || 'Unknown' }}</p
        >
        <p>
          <strong>Original</strong>
          {{ photo?.original_name || 'File name will appear here' }}
          <span v-if="photo?.mime_type"> · {{ photo.mime_type }}</span>
          <span v-if="photo?.size_bytes"> · {{ photo.size_bytes }} bytes</span>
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
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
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
import {
  dateOptimistic,
  datePayload,
  dateSourceLabel,
  photoDateLabel,
  photoId,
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
let startX = 0
let startY = 0
let pinchStart = 0

const photo = computed(() => gallery.viewerPhoto)
const webSrc = computed(() => photoWeb(photo.value))
const dateLabel = computed(() => photoDateLabel(photo.value || {}))
const sourceLabel = computed(() => dateSourceLabel(photo.value || {}))
const canEdit = computed(() => {
  if (!auth.canUpload || !photo.value) return false
  if (auth.isAdmin) return true
  return String(photo.value.owner_id) === String(auth.user?.id)
})
const canShare = computed(() => canEdit.value && auth.canShare)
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
const bleedStyle = computed(() =>
  webSrc.value
    ? { '--an-bleed': `url("${webSrc.value}")` }
    : { '--an-bleed': 'none' }
)
const isDesktop = computed(() => $q.screen.width >= 1024)

function onKey(event) {
  if (event.key === 'Escape') {
    if (infoOpen.value) infoOpen.value = false
    else close()
  }
  if (event.key === 'ArrowRight') gallery.stepViewer(1)
  if (event.key === 'ArrowLeft') gallery.stepViewer(-1)
  if (event.key === 'i' || event.key === 'I') infoOpen.value = !infoOpen.value
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

function close() {
  editing.value = false
  dateOpen.value = false
  gallery.closeViewer()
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
  if (infoOpen.value) return
  overlay.value = !overlay.value
}

function toggleZoom() {
  scale.value = scale.value > 1 ? 1 : 2.2
}

function onShared({ photos }) {
  for (const saved of photos || []) {
    if (saved) gallery.replacePhoto(saved)
  }
}

async function hide() {
  const current = photo.value
  if (!current) return
  try {
    await ensureCsrf()
    const hidden = await hidePhoto(current)
    if (hidden) gallery.replacePhoto(hidden)
    $q.notify({ message: 'Photo hidden.', color: 'dark' })
  } catch (error) {
    $q.notify({
      message: apiErrorMessage(error, 'The photo could not be hidden.'),
      color: 'dark'
    })
  }
}

async function remove() {
  const current = photo.value
  if (!current) return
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
    $q.notify({
      message: 'Moved to Trash',
      color: 'dark',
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
  } catch (error) {
    $q.notify({
      message: apiErrorMessage(error, 'The photo could not be moved to Trash.'),
      color: 'dark'
    })
  }
}

function onTouchStart(event) {
  if (event.touches.length === 2) {
    pinchStart = pinchDistance(event)
    return
  }
  startX = event.touches[0].clientX
  startY = event.touches[0].clientY
}

function onTouchMove(event) {
  if (event.touches.length === 2 && pinchStart) {
    const next = pinchDistance(event)
    scale.value = Math.min(4, Math.max(1, scale.value * (next / pinchStart)))
    pinchStart = next
    return
  }
  dragX.value = event.touches[0].clientX - startX
  dragY.value = event.touches[0].clientY - startY
}

function onTouchEnd() {
  if (dragY.value > 90 && Math.abs(dragX.value) < 80) {
    close()
  } else if (dragY.value < -80) {
    infoOpen.value = true
  } else if (dragX.value < -70) {
    gallery.stepViewer(1)
  } else if (dragX.value > 70) {
    gallery.stepViewer(-1)
  }
  dragX.value = 0
  dragY.value = 0
  pinchStart = 0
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
  transition: transform 0.12s ease;
}

.an-viewer__stage img {
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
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
