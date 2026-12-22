<template>
  <q-page class="an-gallery-page">
    <PhotoLibrary
      :photos="items"
      :loading="loading"
      :error="error"
      empty-title="Nothing has been shared with you yet"
      empty-body="When a family member shares a photo or album with you, it will appear here. Other people’s private photos stay hidden."
      @refresh="load"
    />
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listPhotos } from '@/services/photos'

const items = ref([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await listPhotos({ scope: 'shared' })
    items.value = result.photos
  } catch (err) {
    items.value = []
    error.value = apiErrorMessage(err, 'Shared photos could not be loaded.')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
