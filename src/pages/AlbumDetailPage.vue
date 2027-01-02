<template>
  <q-page class="an-gallery-page">
    <section v-if="album" class="an-album-head">
      <h1 class="an-display">{{ album.name }}</h1>
      <p class="an-muted">{{ visibilityLabel(album.visibility) }}</p>
      <button
        v-if="canManage"
        type="button"
        class="an-album-share"
        @click="shareOpen = true"
      >
        Share album
      </button>
      <div v-if="album.members.length" class="an-album-members">
        <h2>Members</h2>
        <div
          v-for="member in album.members"
          :key="member.id"
          class="an-album-member"
        >
          <span>{{ member.name }}</span>
          <button
            v-if="canManage && member.role !== 'viewer'"
            type="button"
            @click="togglePermission(member)"
          >
            {{
              member.permission === 'contribute'
                ? 'Can add photos'
                : 'View only'
            }}
          </button>
          <small v-else>{{
            member.permission === 'contribute' ? 'Can add photos' : 'View only'
          }}</small>
        </div>
      </div>
      <button
        v-if="canContribute"
        type="button"
        class="an-album-share"
        @click="addOpen = true"
      >
        Add my photos
      </button>
    </section>
    <PhotoLibrary
      :photos="photos"
      :loading="loading"
      :error="error"
      :viewer-context="
        album ? { albumId: album.id, albumName: album.name } : null
      "
      empty-title="This album has no photos yet"
      empty-body="Photos added to the album will appear here in the same dense grid as the library."
      @refresh="load"
    />
    <ShareSheet
      :open="shareOpen"
      :album="album"
      @close="shareOpen = false"
      @saved="load"
    />
    <div v-if="addOpen" class="an-confirm" @click.self="addOpen = false">
      <section class="an-confirm__panel" role="dialog" aria-label="Add photos">
        <h2>Add my photos</h2>
        <p v-if="!ownPhotos.length" class="an-muted">
          Photos you own will appear here so you can add them to this album.
        </p>
        <label v-for="photo in ownPhotos" :key="photo.uuid" class="an-add-row">
          <input v-model="pickedIds" type="checkbox" :value="photo.uuid" />
          <span>{{ photo.caption || photo.original_name || 'Photo' }}</span>
        </label>
        <div class="an-confirm__actions">
          <button type="button" @click="addOpen = false">Cancel</button>
          <button type="button" class="is-primary" @click="addPhotos"
            >Add</button
          >
        </div>
      </section>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import ShareSheet from '@/components/ShareSheet.vue'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import { addAlbumPhotos, getAlbum } from '@/services/albums'
import { listPhotos } from '@/services/photos'
import { setAlbumMember, visibilityLabel } from '@/services/sharing'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const loading = ref(true)
const error = ref('')
const album = ref(null)
const photos = ref([])
const shareOpen = ref(false)
const addOpen = ref(false)
const ownPhotos = ref([])
const pickedIds = ref([])

const canManage = computed(() => {
  if (!album.value) return false
  return auth.isAdmin || String(album.value.owner_id) === String(auth.user?.id)
})

const canContribute = computed(() => {
  if (!auth.canUpload || !album.value) return false
  if (canManage.value) return true
  return album.value.permission === 'contribute'
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    album.value = await getAlbum(route.params.albumId)
    photos.value = album.value?.photos || []
  } catch (err) {
    album.value = null
    photos.value = []
    error.value = apiErrorMessage(
      err,
      'This album could not be loaded. It may have been removed, or you may not have access.'
    )
  } finally {
    loading.value = false
  }
}

async function togglePermission(member) {
  const next = member.permission === 'contribute' ? 'view' : 'contribute'
  try {
    await ensureCsrf()
    await setAlbumMember(album.value.id, member.id, next)
    member.permission = next
  } catch (err) {
    error.value = apiErrorMessage(
      err,
      'The member permission could not be changed.'
    )
  }
}

async function addPhotos() {
  try {
    await ensureCsrf()
    await addAlbumPhotos(album.value.id, pickedIds.value)
    addOpen.value = false
    pickedIds.value = []
    await load()
  } catch (err) {
    error.value = apiErrorMessage(err, 'Those photos could not be added.')
  }
}

watch(addOpen, async open => {
  if (!open) return
  try {
    const result = await listPhotos({ scope: 'mine', perPage: 50 })
    ownPhotos.value = result.photos
  } catch {
    ownPhotos.value = []
  }
})

onMounted(load)
</script>

<style scoped>
.an-album-head {
  padding: 12px 16px 0;
}

.an-album-head h1 {
  margin: 0;
  font-size: 1.6rem;
}

.an-album-share,
.an-album-member button,
.an-confirm__actions button {
  min-height: 44px;
  margin-top: 8px;
  padding: 0 12px;
  border: 0;
  border-radius: 12px;
  background: color-mix(in srgb, var(--an-line) 70%, transparent);
  color: inherit;
  font: inherit;
}

.an-album-members {
  margin-top: 12px;
}

.an-album-members h2 {
  margin: 0 0 8px;
  font-size: 1rem;
}

.an-album-member,
.an-add-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
}

.an-confirm {
  position: fixed;
  inset: 0;
  z-index: 7800;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(20, 16, 12, 0.58);
}

.an-confirm__panel {
  width: 100%;
  max-height: 80vh;
  overflow: auto;
  padding: 20px 16px calc(16px + var(--an-safe-bottom));
  border-radius: 24px 24px 0 0;
  background: var(--an-surface);
}

.an-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.an-confirm__actions .is-primary {
  background: var(--an-terracotta);
  color: white;
}

@media (min-width: 820px) {
  .an-confirm {
    align-items: center;
  }

  .an-confirm__panel {
    width: min(420px, calc(100% - 48px));
    border-radius: 24px;
  }
}
</style>
