<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Organise"
      title="Albums"
      description="Your albums and albums shared with you. New albums start Private."
    />

    <q-tabs v-model="tab" no-caps class="q-mb-md" align="left">
      <q-tab name="mine" label="My albums" />
      <q-tab name="shared" label="Shared with me" />
    </q-tabs>

    <PhotoGridSkeleton v-if="loading" :count="6" />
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
      v-else-if="visibleAlbums.length === 0"
      icon="photo_album"
      :title="tab === 'mine' ? 'No albums yet' : 'Nothing shared with you yet'"
      :body="
        tab === 'mine'
          ? 'Albums you create, such as a wedding or school years, will appear here with a cover photo and a photo count.'
          : 'Albums other family members share with you will appear here.'
      "
    />
    <div v-else class="an-album-grid">
      <AlbumCard
        v-for="album in visibleAlbums"
        :key="album.id"
        :name="album.name"
        :photo-count="album.photos_count || album.photo_count || 0"
        :cover-src="album.cover_url || album.coverUrl || ''"
        @open="openAlbum(album)"
      />
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AlbumCard from '@/components/AlbumCard.vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'
import { useAuthStore } from '@/stores/auth'

const tab = ref('mine')
const router = useRouter()
const auth = useAuthStore()

const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/albums'),
  'Albums could not be loaded.'
)

const visibleAlbums = computed(() => {
  return items.value.filter(album => {
    const ownerId = album.owner_id || album.ownerId
    const mine = ownerId == null || ownerId === auth.user?.id
    return tab.value === 'mine' ? mine : !mine
  })
})

function openAlbum(album) {
  router.push({ name: 'album-detail', params: { albumId: album.id } })
}
</script>

<style scoped>
.an-album-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--an-space-4);
}

@media (min-width: 600px) {
  .an-album-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .an-album-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
