<template>
  <q-page class="an-gallery-page an-albums">
    <header class="an-albums__intro">
      <p class="an-albums__eyebrow">Collections</p>
      <h1 class="an-display">Albums</h1>
      <p class="an-muted">Covers, shared albums, and library shortcuts.</p>
    </header>
    <section class="an-albums__section">
      <h2 class="an-display an-albums__heading">My albums</h2>
      <PhotoGridSkeleton v-if="loading" :count="4" :columns="2" />
      <AppEmptyState
        v-else-if="myAlbums.length === 0"
        title="No albums yet"
        body="Albums you create will appear here as large covers with the title on the photo."
      />
      <div v-else class="an-albums__grid">
        <button
          v-for="item in myAlbums"
          :key="item.id"
          type="button"
          class="an-cover"
          @click="openAlbum(item)"
        >
          <img v-if="item.cover" :src="item.cover" :alt="item.name" />
          <span v-else class="an-cover__fallback">Cover will appear here</span>
          <span class="an-cover__meta">
            <strong>{{ item.name }}</strong>
            <small>{{ item.countLabel }}</small>
          </span>
        </button>
      </div>
    </section>

    <section class="an-albums__section">
      <h2 class="an-display an-albums__heading">Shared albums</h2>
      <p v-if="!loading && sharedAlbums.length === 0" class="an-muted">
        Albums other family members share with you will appear here.
      </p>
      <div v-else class="an-albums__grid">
        <button
          v-for="item in sharedAlbums"
          :key="item.id"
          type="button"
          class="an-cover"
          @click="openAlbum(item)"
        >
          <img v-if="item.cover" :src="item.cover" :alt="item.name" />
          <span v-else class="an-cover__fallback">Cover will appear here</span>
          <span class="an-cover__meta">
            <strong>{{ item.name }}</strong>
            <small>{{ item.countLabel }}</small>
          </span>
        </button>
      </div>
    </section>

    <section class="an-albums__section">
      <h2 class="an-display an-albums__heading">People</h2>
      <div v-if="people.length" class="an-faces">
        <button
          v-for="person in people"
          :key="person.id"
          type="button"
          class="an-face"
          @click="router.push({ name: 'search' })"
        >
          <span>{{ initials(person.name) }}</span>
          <small>{{ person.name }}</small>
        </button>
      </div>
      <p v-else class="an-muted">
        People tagged on photos you can see will appear here as circular
        avatars.
      </p>
    </section>

    <section class="an-albums__section">
      <h2 class="an-display an-albums__heading">Places</h2>
      <div v-if="places.length" class="an-places">
        <button
          v-for="place in places"
          :key="place.id"
          type="button"
          class="an-place"
          @click="router.push({ name: 'search' })"
        >
          {{ place.name }}
        </button>
      </div>
      <p v-else class="an-muted">
        Places saved on photos you can see will appear here.
      </p>
    </section>

    <section class="an-albums__section">
      <h2 class="an-display an-albums__heading">Library</h2>
      <button
        v-for="row in utilityRows"
        :key="row.id"
        type="button"
        class="an-utility"
        @click="row.open()"
      >
        <q-icon :name="row.icon" />
        <span>{{ row.label }}</span>
        <small>{{ row.count }}</small>
      </button>
    </section>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppEmptyState from '@/components/AppEmptyState.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import { api, unwrapList } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'

const router = useRouter()
const auth = useAuthStore()
const gallery = useGalleryStore()

const albums = ref([])
const people = ref([])
const places = ref([])
const photos = ref([])
const trash = ref([])
const loading = ref(true)

onMounted(async () => {
  loading.value = true
  const [albumRes, peopleRes, placeRes, photoRes, trashRes] =
    await Promise.allSettled([
      api.get('/api/albums'),
      api.get('/api/people'),
      api.get('/api/places'),
      api.get('/api/photos', { params: { scope: 'all' } }),
      api.get('/api/trash')
    ])
  albums.value =
    albumRes.status === 'fulfilled' ? unwrapList(albumRes.value.data) : []
  people.value =
    peopleRes.status === 'fulfilled' ? unwrapList(peopleRes.value.data) : []
  places.value =
    placeRes.status === 'fulfilled' ? unwrapList(placeRes.value.data) : []
  photos.value =
    photoRes.status === 'fulfilled' ? unwrapList(photoRes.value.data) : []
  trash.value =
    trashRes.status === 'fulfilled' ? unwrapList(trashRes.value.data) : []
  loading.value = false
})

function albumItem(album) {
  const count = album.photos_count || album.photo_count || 0
  return {
    id: album.id,
    name: album.name,
    cover: album.cover_url || album.coverUrl || '',
    countLabel: count === 1 ? '1 photo' : `${count} photos`
  }
}

function initials(name) {
  return String(name || '?')
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function openAlbum(item) {
  router.push({ name: 'album-detail', params: { albumId: item.id } })
}

const myAlbums = computed(() =>
  albums.value
    .filter(album => {
      const ownerId = album.owner_id || album.ownerId
      return ownerId == null || ownerId === auth.user?.id
    })
    .map(albumItem)
)

const sharedAlbums = computed(() =>
  albums.value
    .filter(album => {
      const ownerId = album.owner_id || album.ownerId
      return ownerId != null && ownerId !== auth.user?.id
    })
    .map(albumItem)
)

const favoriteCount = computed(
  () => photos.value.filter(photo => gallery.isFavorite(photo)).length
)

const utilityRows = computed(() => [
  {
    id: 'favorites',
    icon: 'favorite',
    label: 'Favorites',
    count: favoriteCount.value,
    open: () => router.push({ name: 'timeline', query: { view: 'favorites' } })
  },
  {
    id: 'hidden',
    icon: 'visibility_off',
    label: 'Hidden',
    count: photos.value.filter(photo => gallery.isHidden(photo)).length,
    open: () => router.push({ name: 'timeline', query: { view: 'hidden' } })
  },
  {
    id: 'recent',
    icon: 'schedule',
    label: 'Recently added',
    count: photos.value.length,
    open: () => router.push({ name: 'timeline' })
  },
  {
    id: 'trash',
    icon: 'delete',
    label: 'Trash',
    count: trash.value.length,
    open: () => router.push({ name: 'trash' })
  }
])
</script>

<style scoped>
.an-albums {
  padding: 8px 16px calc(var(--an-tabbar) + 24px);
}

.an-albums__intro {
  margin-bottom: 18px;
}

.an-albums__eyebrow {
  margin: 0 0 2px;
  color: var(--an-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.an-albums__intro h1 {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  line-height: 1.05;
}

.an-albums__intro p.an-muted {
  margin: 6px 0 0;
}

.an-albums__section {
  margin-bottom: 28px;
}

.an-albums__heading {
  margin: 0 0 12px;
  font-size: 1.45rem;
}

.an-albums__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (min-width: 820px) {
  .an-albums__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1440px) {
  .an-albums__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.an-cover {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  overflow: hidden;
  border-radius: 22px;
  background: color-mix(in srgb, var(--an-line) 60%, var(--an-paper));
  color: white;
  text-align: left;
}

.an-cover img,
.an-cover__fallback {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-cover__fallback {
  display: grid;
  place-items: center;
  color: var(--an-muted);
  padding: 16px;
  text-align: center;
}

.an-cover__meta {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  gap: 2px;
  padding: 36px 12px 12px;
  background: linear-gradient(transparent, rgba(20, 14, 10, 0.75));
}

.an-faces,
.an-places {
  display: flex;
  gap: 12px;
  overflow-x: auto;
}

.an-face {
  display: grid;
  justify-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  color: inherit;
}

.an-face span {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, var(--an-terracotta), var(--an-brass));
  color: white;
  font-weight: 700;
}

.an-place {
  min-height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-olive) 16%, transparent);
  color: var(--an-olive);
}

.an-utility {
  display: grid;
  grid-template-columns: 28px 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 52px;
  border: 0;
  border-bottom: 1px solid var(--an-line);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}
</style>
