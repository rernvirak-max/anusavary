<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Album"
      :title="album?.name || 'Album'"
      description="Photos in this album will appear here. Removing a photo from the album does not delete the photo."
    />

    <PhotoGridSkeleton v-if="loading" />
    <AppEmptyState
      v-else-if="error"
      icon="photo_album"
      title="This album is not available"
      :body="error"
    >
      <template #actions>
        <q-btn flat no-caps to="/albums" label="Back to albums" />
      </template>
    </AppEmptyState>
    <AppEmptyState
      v-else-if="photos.length === 0"
      title="This album has no photos yet"
      body="Photos added to the album will appear in this grid. The album cover will use the chosen photo, or the first photo if none is set."
    />
    <div v-else class="an-grid">
      <PhotoTile
        v-for="photo in photos"
        :key="photo.id || photo.uuid"
        :src="photo.thumb_url || photo.thumbUrl || ''"
        :label="photo.caption || photo.original_name || 'Photo'"
        :caption="photo.date_label || ''"
        @open="openPhoto(photo)"
      />
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoTile from '@/components/PhotoTile.vue'
import { api, apiErrorMessage, unwrapList, unwrapRecord } from '@/services/api'

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const album = ref(null)
const photos = ref([])

onMounted(async () => {
  try {
    const { data } = await api.get(`/api/albums/${route.params.albumId}`)
    album.value = unwrapRecord(data)
    photos.value = unwrapList(album.value?.photos || data?.photos || [])
  } catch (err) {
    if (err?.response?.status === 404) {
      error.value =
        'Open an album from the Albums list to see its photos. This album may have been removed, or you may not have access.'
    } else {
      error.value = apiErrorMessage(
        err,
        'This album could not be loaded. Try again from the Albums list.'
      )
    }
  } finally {
    loading.value = false
  }
})

function openPhoto(photo) {
  router.push({
    name: 'photo-detail',
    params: { photoId: photo.uuid || photo.id }
  })
}
</script>
