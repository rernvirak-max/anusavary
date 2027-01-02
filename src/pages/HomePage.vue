<template>
  <q-page class="an-home">
    <div class="an-shell-width an-home__inner">
      <header class="an-home__header an-animate-in">
        <div>
          <p class="an-home__eyebrow">Anusavary</p>
          <h1 class="an-display">{{ greeting }}</h1>
          <p class="an-muted">{{ subtitle }}</p>
        </div>
        <button
          v-if="auth.canUpload"
          type="button"
          class="an-home__upload"
          @click="pickOrUpload"
        >
          <q-icon name="add" size="20px" />
          Upload
        </button>
      </header>

      <DateStrip
        class="an-home__dates an-animate-in an-animate-in-delay-1"
        :month-label="monthLabel(monthKey)"
        :days="stripDays"
        :selected-key="selectedDay"
        @select="onSelectDay"
        @month-click="cycleMonth"
      />

      <div v-if="loading" class="an-home__grid">
        <div class="an-skeleton an-home__hero-skel" />
        <div class="an-skeleton an-home__card-skel" />
        <div class="an-skeleton an-home__card-skel" />
        <div class="an-skeleton an-home__card-skel" />
      </div>

      <AppEmptyState
        v-else-if="error"
        icon="cloud_off"
        title="Home could not be loaded"
        :body="error"
      >
        <template #actions>
          <q-btn
            color="primary"
            unelevated
            no-caps
            label="Try again"
            @click="reload"
          />
        </template>
      </AppEmptyState>

      <template v-else>
        <div class="an-home__grid an-animate-in an-animate-in-delay-2">
          <article
            class="an-home__hero"
            :class="{ 'an-home__hero--empty': !featured }"
          >
            <img
              v-if="featuredThumb"
              :src="featuredThumb"
              :alt="featured?.title || 'Featured memory'"
            />
            <div class="an-home__hero-copy">
              <span class="an-icon-circle" aria-hidden="true">
                <q-icon name="auto_awesome" size="18px" />
              </span>
              <div>
                <p>{{ featured?.title || 'Your archive' }}</p>
                <h2 class="an-display">
                  {{ featured?.subtitle || 'Upload a photo to begin' }}
                </h2>
              </div>
              <button
                v-if="featured?.photo"
                type="button"
                class="an-arrow-btn"
                aria-label="Open featured memory"
                @click="event => openPhoto(featured.photo, event)"
              >
                <q-icon name="north_east" size="16px" />
              </button>
              <button
                v-else-if="auth.canUpload"
                type="button"
                class="an-arrow-btn"
                aria-label="Upload photos"
                @click="pickOrUpload"
              >
                <q-icon name="north_east" size="16px" />
              </button>
            </div>
          </article>

          <GlassCard
            icon="photo_library"
            label="Photos"
            :value="stats.photos"
            unit="in library"
            hint="Open the full timeline"
            to="/timeline"
          />
          <GlassCard
            icon="photo_album"
            label="Albums"
            :value="stats.albums"
            unit="collections"
            hint="Browse covers and shared albums"
            to="/albums"
          />
          <GlassCard
            icon="group"
            label="Shared"
            :value="stats.shared"
            unit="with you"
            hint="Photos family shared"
            tone="aurora"
            to="/shared"
          />
        </div>

        <section class="an-home__recent an-animate-in an-animate-in-delay-3">
          <div class="an-home__section-head">
            <h2 class="an-display">{{ recentTitle }}</h2>
            <router-link class="an-home__link" to="/timeline"
              >See all</router-link
            >
          </div>

          <AppEmptyState
            v-if="visiblePhotos.length === 0"
            title="No photos on this day"
            :body="
              selectedDay
                ? 'Pick another day with a dot, or upload photos for this date.'
                : 'Photos you can see will appear here as soon as they are in the archive.'
            "
          >
            <template #actions>
              <q-btn
                v-if="auth.canUpload"
                color="primary"
                unelevated
                no-caps
                label="Upload photos"
                @click="pickOrUpload"
              />
              <q-btn
                v-if="selectedDay"
                flat
                no-caps
                label="Clear day"
                @click="selectedDay = ''"
              />
            </template>
          </AppEmptyState>

          <div v-else class="an-home__thumbs">
            <button
              v-for="photo in visiblePhotos.slice(0, 12)"
              :key="photoId(photo)"
              type="button"
              class="an-home__thumb"
              @click="event => openPhoto(photo, event)"
            >
              <img
                v-if="photoThumb(photo)"
                :src="photoThumb(photo)"
                :alt="photo.caption || photo.original_name || 'Photo'"
              />
              <span v-else class="an-home__thumb-fallback">Processing</span>
            </button>
          </div>
        </section>
      </template>
    </div>

    <div class="an-home__tray-wrap">
      <BottomTray
        title="Quick actions"
        subtitle="Upload, favorites, trash, and family"
        :raised="trayRaised"
        @toggle="trayRaised = !trayRaised"
      >
        <TrayTile
          v-if="auth.canUpload"
          icon="file_upload"
          label="Upload"
          value="Add"
          hint="Private by default"
          tone="teal"
          :progress="uploadProgress"
          @click="pickOrUpload"
        />
        <TrayTile
          icon="favorite"
          label="Favorites"
          :value="favoriteCount"
          hint="Saved memories"
          tone="olive"
          to="/timeline?view=favorites"
        />
        <TrayTile
          icon="delete"
          label="Trash"
          value="Open"
          hint="Restore before days run out"
          tone="copper"
          to="/trash"
        />
        <TrayTile
          v-if="auth.isAdmin"
          icon="manage_accounts"
          label="Family"
          value="Invite"
          hint="Roles and invites"
          tone="slate"
          to="/family"
        />
      </BottomTray>
    </div>

    <PhotoViewer v-if="gallery.viewerOpen" />
  </q-page>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import BottomTray from '@/components/BottomTray.vue'
import DateStrip from '@/components/DateStrip.vue'
import GlassCard from '@/components/GlassCard.vue'
import PhotoViewer from '@/components/PhotoViewer.vue'
import TrayTile from '@/components/TrayTile.vue'
import { apiErrorMessage } from '@/services/api'
import { listAlbums } from '@/services/albums'
import { listPhotos, timelineSummary } from '@/services/photos'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'
import { useUploadStore } from '@/stores/uploads'
import {
  buildDateStripDays,
  featuredMemory,
  filterPhotosByDay,
  monthKeyFromDate,
  monthLabel,
  photoDayKey,
  shiftMonthKey
} from '@/utils/dateStrip'
import { photoId, photoProcessing, photoThumb } from '@/utils/photos'

const auth = useAuthStore()
const gallery = useGalleryStore()
const uploads = useUploadStore()

const loading = ref(true)
const error = ref('')
const photos = ref([])
const sharedCount = ref(0)
const albumCount = ref(0)
const yearCount = ref(0)
const monthKey = ref(monthKeyFromDate(new Date()))
const selectedDay = ref('')
const trayRaised = ref(true)
let pollTimer = 0

const greeting = computed(() => {
  const hour = new Date().getHours()
  const name = auth.user?.name?.split(' ')[0] || 'there'
  if (hour < 12) return `Good morning, ${name}`
  if (hour < 18) return `Good afternoon, ${name}`
  return `Good evening, ${name}`
})

const subtitle = computed(() =>
  selectedDay.value
    ? 'Showing photos from the day you picked.'
    : 'A quieter home for the family’s photos.'
)

const stripDays = computed(() =>
  buildDateStripDays(monthKey.value, photos.value)
)

const featured = computed(() => featuredMemory(photos.value))
const featuredThumb = computed(() =>
  featured.value?.photo ? photoThumb(featured.value.photo) : ''
)

const visiblePhotos = computed(() =>
  filterPhotosByDay(photos.value, selectedDay.value)
)

const recentTitle = computed(() =>
  selectedDay.value ? 'That day' : 'Recent in library'
)

const favoriteCount = computed(() => gallery.favorites.length)

const uploadProgress = computed(() => {
  if (!uploads.items?.length) return null
  const active = uploads.items.filter(item =>
    ['queued', 'uploading', 'created'].includes(item.phase)
  )
  if (!active.length) return uploads.sheetOpen ? 100 : null
  const sum = active.reduce((acc, item) => acc + (item.progress || 0), 0)
  return Math.round(sum / active.length)
})

const stats = computed(() => ({
  photos: yearCount.value || photos.value.length,
  albums: albumCount.value,
  shared: sharedCount.value
}))

function cycleMonth() {
  monthKey.value = shiftMonthKey(monthKey.value, -1)
  selectedDay.value = ''
}

function onSelectDay(day) {
  selectedDay.value = selectedDay.value === day.key ? '' : day.key
}

function openPhoto(photo, event) {
  const node = event?.currentTarget
  const rect = node?.getBoundingClientRect?.()
  const origin = rect
    ? { x: rect.left, y: rect.top, width: rect.width, height: rect.height }
    : null
  gallery.setPhotos(visiblePhotos.value)
  gallery.openViewer(photo, origin)
}

function pickOrUpload() {
  uploads.requestPick()
}

async function reload(quiet = false) {
  if (!quiet) loading.value = true
  error.value = ''
  try {
    const [mine, shared, albums, summary] = await Promise.all([
      listPhotos({ scope: 'mine', page: 1, perPage: 60 }),
      listPhotos({ scope: 'shared', page: 1, perPage: 50 }).catch(() => ({
        photos: [],
        hasMore: false,
        page: 1
      })),
      listAlbums().catch(() => []),
      timelineSummary('mine').catch(() => null)
    ])
    photos.value = mine.photos
    sharedCount.value = shared.photos.length
    albumCount.value = albums.length
    if (summary?.years?.length) {
      yearCount.value = summary.years.reduce(
        (sum, row) => sum + (row.count || 0),
        0
      )
      yearCount.value += summary.undated || 0
    } else {
      yearCount.value = mine.photos.length
    }
    const latestDated = mine.photos.find(photo => photoDayKey(photo))
    if (latestDated) {
      const key = photoDayKey(latestDated)
      monthKey.value = key.slice(0, 7)
    }
  } catch (err) {
    if (!quiet) photos.value = []
    error.value = apiErrorMessage(err, 'Home could not be loaded.')
  } finally {
    loading.value = false
  }
}

watch(
  () => uploads.libraryEpoch,
  (value, previous) => {
    if (value && value !== previous) reload(true)
  }
)

function pollProcessing() {
  const waiting = photos.value.some(photo =>
    ['pending', 'processing'].includes(photoProcessing(photo))
  )
  if (waiting) reload(true)
}

onMounted(() => {
  reload()
  pollTimer = window.setInterval(pollProcessing, 8000)
})

onUnmounted(() => {
  window.clearInterval(pollTimer)
})
</script>

<style scoped>
.an-home {
  min-height: 100%;
  padding-bottom: 24px;
}

.an-home__inner {
  padding: 8px 16px 28px;
}

@media (min-width: 900px) {
  .an-home__inner {
    padding: 8px 28px 36px;
  }
}

.an-home__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.an-home__eyebrow {
  margin: 0 0 4px;
  color: var(--an-muted);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.an-home__header h1 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 2.8rem);
  line-height: 1.05;
}

.an-home__header p.an-muted {
  margin: 6px 0 0;
}

.an-home__upload {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 42px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--an-radius-pill);
  background: #111;
  color: #fff;
  font: inherit;
  font-weight: 600;
  box-shadow: 0 12px 28px rgba(17, 17, 17, 0.2);
}

.an-home__dates {
  margin-bottom: 22px;
}

.an-home__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 28px;
}

.an-home__hero {
  position: relative;
  grid-column: 1 / -1;
  min-height: 280px;
  border-radius: var(--an-radius);
  overflow: hidden;
  background: #1a1a1a;
  box-shadow: var(--an-shadow);
  animation: an-scale-in 0.5s ease both;
}

.an-home__hero img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: grayscale(0.35) contrast(1.05);
}

.an-home__hero--empty {
  background:
    linear-gradient(
      135deg,
      rgba(140, 190, 255, 0.35),
      rgba(255, 180, 140, 0.3)
    ),
    #d8d8de;
}

.an-home__hero-copy {
  position: absolute;
  inset: auto 0 0 0;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  align-items: end;
  padding: 20px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.62));
  color: #fff;
}

.an-home__hero-copy p {
  margin: 0 0 4px;
  font-size: 0.82rem;
  opacity: 0.8;
}

.an-home__hero-copy h2 {
  margin: 0;
  font-size: clamp(1.4rem, 3vw, 2rem);
}

.an-home__hero .an-icon-circle {
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
  box-shadow: none;
}

.an-home__hero-skel,
.an-home__card-skel {
  min-height: 168px;
  border-radius: var(--an-radius);
}

.an-home__hero-skel {
  grid-column: 1 / -1;
  min-height: 280px;
}

.an-home__section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.an-home__section-head h2 {
  margin: 0;
  font-size: 1.45rem;
}

.an-home__link {
  color: var(--an-ink);
  font-weight: 600;
  text-decoration: none;
}

.an-home__thumbs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.an-home__thumb {
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 18px;
  overflow: hidden;
  background: var(--an-fill);
  cursor: pointer;
}

.an-home__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s ease;
}

.an-home__thumb:hover img {
  transform: scale(1.04);
}

.an-home__thumb-fallback {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  color: var(--an-muted);
  font-size: 0.78rem;
}

.an-home__tray-wrap {
  width: min(100%, var(--an-content-max));
  margin: 28px auto 0;
  padding: 0 12px;
}

@media (min-width: 900px) {
  .an-home__grid {
    grid-template-columns: 1.35fr repeat(3, minmax(0, 1fr));
  }

  .an-home__hero {
    grid-column: 1 / 2;
    grid-row: 1 / 3;
    min-height: 100%;
  }

  .an-home__thumbs {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .an-home__thumbs {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
