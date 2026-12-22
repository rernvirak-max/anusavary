<template>
  <div
    class="an-viewer"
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
      <button type="button" @click="share">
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
      <a :href="originalHref" target="_blank" rel="noreferrer">
        <q-icon name="download" />
        <span>Download</span>
      </a>
      <button type="button" @click="remove">
        <q-icon name="delete" />
        <span>Delete</span>
      </button>
    </div>

    <section v-if="infoOpen" class="an-viewer__info" @click.stop>
      <button type="button" class="an-viewer__handle" @click="infoOpen = false">
        Close details
      </button>
      <h2 class="an-display">Details</h2>
      <p><strong>Date</strong> {{ dateLabel }}</p>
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
      <p class="an-muted">{{ photo?.caption || 'No caption yet' }}</p>
      <p class="an-muted">{{
        photo?.story || 'A longer story can be written here.'
      }}</p>
    </section>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import { apiBaseUrl } from '@/services/api'
import { useGalleryStore } from '@/stores/gallery'
import { photoDateLabel, photoId, photoWeb } from '@/utils/photos'

const $q = useQuasar()
const gallery = useGalleryStore()
const overlay = ref(true)
const infoOpen = ref(false)
const scale = ref(1)
const dragX = ref(0)
const dragY = ref(0)
let startX = 0
let startY = 0
let pinchStart = 0

const photo = computed(() => gallery.viewerPhoto)
const webSrc = computed(() => photoWeb(photo.value))
const dateLabel = computed(() => photoDateLabel(photo.value || {}))
const peopleLabel = computed(() => {
  const people = photo.value?.people
  if (!Array.isArray(people) || people.length === 0)
    return 'No people tagged yet'
  return people.map(person => person.name).join(', ')
})
const originalHref = computed(
  () => `${apiBaseUrl}/api/photos/${photoId(photo.value)}/original`
)

function close() {
  gallery.closeViewer()
}

function toggleOverlay() {
  if (infoOpen.value) return
  overlay.value = !overlay.value
}

function toggleZoom() {
  scale.value = scale.value > 1 ? 1 : 2.2
}

function share() {
  $q.notify({
    message:
      'Sharing stays inside the family archive. Public links are not part of the MVP.',
    color: 'dark'
  })
}

function remove() {
  $q.notify({
    message:
      'Delete will move this photo to Trash when the trash API is wired.',
    color: 'dark'
  })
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
  padding: 8px 8px calc(10px + var(--an-safe-bottom));
  background: linear-gradient(to top, rgba(0, 0, 0, 0.7), transparent);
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
  height: 100%;
  display: grid;
  place-items: center;
  transition: transform 0.12s ease;
}

.an-viewer__stage img {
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
  background: #161311;
  border-radius: 18px 18px 0 0;
}

.an-viewer__handle {
  width: 100%;
  border: 0;
  background: transparent;
  color: #d8cfc4;
  min-height: 36px;
}
</style>
