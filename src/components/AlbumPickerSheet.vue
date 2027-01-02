<template>
  <q-dialog
    :model-value="open"
    position="bottom"
    @update:model-value="value => !value && emit('close')"
  >
    <q-card class="an-album-sheet">
      <div class="an-album-sheet__handle" aria-hidden="true" />
      <header class="an-album-sheet__head">
        <div>
          <p class="an-muted">Add to album</p>
          <h2 class="an-display">{{ countLabel }}</h2>
        </div>
        <button
          type="button"
          class="an-album-sheet__close"
          @click="emit('close')"
        >
          Close
        </button>
      </header>

      <div v-if="loading" class="an-album-sheet__list">
        <div v-for="n in 4" :key="n" class="an-skeleton an-album-sheet__skel" />
      </div>
      <AppEmptyState
        v-else-if="error"
        icon="cloud_off"
        title="Albums could not be loaded"
        :body="error"
      >
        <template #actions>
          <q-btn
            color="primary"
            unelevated
            no-caps
            label="Try again"
            @click="load"
          />
        </template>
      </AppEmptyState>
      <AppEmptyState
        v-else-if="albums.length === 0"
        title="No albums yet"
        body="Create an album first, then add these photos to it."
      >
        <template #actions>
          <q-btn
            color="primary"
            unelevated
            no-caps
            label="Go to Albums"
            :to="{ name: 'albums' }"
            @click="emit('close')"
          />
        </template>
      </AppEmptyState>
      <div v-else class="an-album-sheet__list">
        <button
          v-for="album in albums"
          :key="album.id"
          type="button"
          class="an-album-sheet__row"
          :disabled="busyId === album.id"
          @click="pick(album)"
        >
          <span class="an-album-sheet__cover">
            <img
              v-if="coverFor(album)"
              :src="coverFor(album)"
              :alt="album.name"
            />
            <q-icon v-else name="photo_album" size="22px" />
          </span>
          <span class="an-album-sheet__meta">
            <strong>{{ album.name }}</strong>
            <small class="an-muted">{{ albumCount(album) }}</small>
          </span>
          <q-spinner v-if="busyId === album.id" size="18px" />
          <q-icon v-else name="chevron_right" size="20px" />
        </button>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import { addAlbumPhotos, listAlbums } from '@/services/albums'
import { photoThumb } from '@/utils/photos'
import { toast, toastError } from '@/utils/notify'

const props = defineProps({
  open: { type: Boolean, default: false },
  photoIds: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'saved'])

const albums = ref([])
const loading = ref(false)
const error = ref('')
const busyId = ref(null)

const countLabel = computed(() => {
  const count = props.photoIds.length
  return count === 1 ? '1 photo' : `${count} photos`
})

function coverFor(album) {
  const photo = album.photos?.[0] || album.cover_photo || null
  return photo ? photoThumb(photo) : album.cover_url || ''
}

function albumCount(album) {
  const count =
    album.photos_count ?? album.photo_count ?? album.photos?.length ?? null
  if (count == null) return 'Album'
  return count === 1 ? '1 photo' : `${count} photos`
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    albums.value = await listAlbums()
  } catch (err) {
    albums.value = []
    error.value = apiErrorMessage(err, 'Albums could not be loaded.')
  } finally {
    loading.value = false
  }
}

async function pick(album) {
  if (!props.photoIds.length || busyId.value) return
  busyId.value = album.id
  try {
    await ensureCsrf()
    await addAlbumPhotos(album.id, props.photoIds)
    toast(`Added to ${album.name}`)
    emit('saved', { album })
    emit('close')
  } catch (err) {
    toastError(apiErrorMessage(err, 'Photos could not be added to the album.'))
  } finally {
    busyId.value = null
  }
}

watch(
  () => props.open,
  value => {
    if (value) load()
  }
)
</script>

<style scoped>
.an-album-sheet {
  width: min(520px, 100vw);
  max-height: min(78vh, 720px);
  margin: 0;
  border-radius: 24px 24px 0 0;
  background: var(--an-glass-strong);
  backdrop-filter: var(--an-blur);
  color: var(--an-ink);
  overflow: hidden;
}

.an-album-sheet__handle {
  width: 36px;
  height: 5px;
  margin: 10px auto 0;
  border-radius: 999px;
  background: var(--an-line);
}

.an-album-sheet__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px 8px;
}

.an-album-sheet__head p {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.an-album-sheet__head h2 {
  margin: 4px 0 0;
  font-size: 1.45rem;
}

.an-album-sheet__close {
  min-height: 36px;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  font-weight: 600;
}

.an-album-sheet__list {
  display: grid;
  gap: 4px;
  padding: 8px 12px calc(18px + var(--an-safe-bottom));
  overflow: auto;
  max-height: 56vh;
}

.an-album-sheet__row {
  display: grid;
  grid-template-columns: 48px 1fr auto;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 8px 10px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}

.an-album-sheet__row:active {
  background: var(--an-line);
}

.an-album-sheet__cover {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  overflow: hidden;
  border-radius: 14px;
  background: var(--an-fill);
  color: var(--an-muted);
}

.an-album-sheet__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-album-sheet__meta {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.an-album-sheet__meta strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.an-album-sheet__skel {
  height: 64px;
  border-radius: 16px;
}
</style>
