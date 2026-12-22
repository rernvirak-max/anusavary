<template>
  <q-page class="an-gallery-page an-albums">
    <section
      v-for="section in sections"
      :key="section.id"
      class="an-albums__section"
    >
      <h2 class="an-albums__heading">{{ section.title }}</h2>
      <PhotoGridSkeleton v-if="section.loading" :count="4" :columns="2" />
      <p
        v-else-if="section.items.length === 0"
        class="an-muted an-albums__empty"
      >
        {{ section.empty }}
      </p>
      <div v-else class="an-albums__grid">
        <button
          v-for="item in section.items"
          :key="item.id || item.name"
          type="button"
          class="an-cover"
          @click="section.open(item)"
        >
          <span class="an-cover__art">
            <img v-if="item.cover" :src="item.cover" :alt="item.name" />
            <span v-else>Cover will appear here</span>
          </span>
          <strong>{{ item.name }}</strong>
          <span class="an-muted">{{ item.countLabel }}</span>
        </button>
      </div>
    </section>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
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

const favoriteItems = computed(() =>
  photos.value
    .filter(photo => gallery.isFavorite(photo))
    .map(photo => ({
      id: photo.uuid || photo.id,
      name: photo.caption || photo.original_name || 'Favorite photo',
      cover: photo.thumb_url || '',
      countLabel: 'Favorite'
    }))
)

const sections = computed(() => [
  {
    id: 'mine',
    title: 'My albums',
    loading: loading.value,
    items: myAlbums.value,
    empty:
      'Albums you create will appear here as large covers with a photo count.',
    open: item =>
      router.push({ name: 'album-detail', params: { albumId: item.id } })
  },
  {
    id: 'shared',
    title: 'Shared albums',
    loading: loading.value,
    items: sharedAlbums.value,
    empty: 'Albums other family members share with you will appear here.',
    open: item =>
      router.push({ name: 'album-detail', params: { albumId: item.id } })
  },
  {
    id: 'people',
    title: 'People',
    loading: loading.value,
    items: people.value.map(person => ({
      id: person.id,
      name: person.name,
      cover: '',
      countLabel: 'Photos of this person will appear here'
    })),
    empty: 'People tagged on photos you can see will appear here.',
    open: () => router.push({ name: 'search' })
  },
  {
    id: 'places',
    title: 'Places',
    loading: loading.value,
    items: places.value.map(place => ({
      id: place.id,
      name: place.name,
      cover: '',
      countLabel: 'Photos from this place will appear here'
    })),
    empty: 'Places saved on photos you can see will appear here.',
    open: () => router.push({ name: 'search' })
  },
  {
    id: 'favorites',
    title: 'Favorites',
    loading: loading.value,
    items: favoriteItems.value,
    empty: 'Photos you mark as Favorite will appear here.',
    open: item =>
      router.push({ name: 'photo-detail', params: { photoId: item.id } })
  },
  {
    id: 'trash',
    title: 'Trash',
    loading: loading.value,
    items: trash.value.map(photo => ({
      id: photo.uuid || photo.id,
      name: photo.caption || photo.original_name || 'Deleted photo',
      cover: photo.thumb_url || '',
      countLabel: 'In trash'
    })),
    empty: 'Photos you delete stay in Trash for 30 days.',
    open: () => router.push({ name: 'trash' })
  }
])
</script>

<style scoped>
.an-albums {
  padding: 8px 12px calc(var(--an-tabbar) + 24px);
}

.an-albums__section {
  margin-bottom: 28px;
}

.an-albums__heading {
  margin: 0 0 10px;
  font-size: 1.05rem;
}

.an-albums__empty {
  margin: 0;
  line-height: 1.5;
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
  display: grid;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
}

.an-cover__art {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 18px;
  background: color-mix(in srgb, var(--an-line) 60%, var(--an-paper));
  color: var(--an-muted);
  font-size: 0.85rem;
  text-align: center;
  padding: 12px;
}

.an-cover__art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
