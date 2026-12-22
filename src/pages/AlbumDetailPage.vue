<template>
  <q-page class="an-gallery-page">
    <PhotoLibrary
      :photos="photos"
      :loading="loading"
      :error="error"
      empty-title="This album has no photos yet"
      empty-body="Photos added to the album will appear here in the same dense grid as the library."
      @refresh="load"
    />
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { api, apiErrorMessage, unwrapList, unwrapRecord } from '@/services/api'

const route = useRoute()
const loading = ref(true)
const error = ref('')
const photos = ref([])

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get(`/api/albums/${route.params.albumId}`)
    const album = unwrapRecord(data)
    photos.value = unwrapList(album?.photos || data?.photos || [])
  } catch (err) {
    photos.value = []
    error.value = apiErrorMessage(
      err,
      'This album could not be loaded. It may have been removed, or you may not have access.'
    )
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
