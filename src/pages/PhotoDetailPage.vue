<template>
  <q-page class="an-gallery-page an-viewer-page">
    <PhotoLibrary
      :photos="photos"
      :loading="loading"
      :error="error"
      empty-title="This photo is not available"
      empty-body="Open a photo from Photos to see it full screen. This photo may have been removed, or you may not have access."
      @refresh="load"
    />
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { api, apiErrorMessage, unwrapRecord } from '@/services/api'
import { useGalleryStore } from '@/stores/gallery'

const route = useRoute()
const gallery = useGalleryStore()
const photos = ref([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get(`/api/photos/${route.params.photoId}`)
    const photo = unwrapRecord(data)
    photos.value = photo ? [photo] : []
    if (photo) {
      gallery.setPhotos(photos.value)
      gallery.openViewer(photo)
    } else {
      error.value =
        'Open a photo from Photos to see it full screen. This photo may have been removed, or you may not have access.'
    }
  } catch (err) {
    photos.value = []
    if (err?.response?.status === 404) {
      error.value =
        'Open a photo from Photos to see it full screen. This photo may have been removed, or you may not have access.'
    } else {
      error.value = apiErrorMessage(
        err,
        'This photo could not be loaded. Try again from Photos.'
      )
    }
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
