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
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'

const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/photos', { scope: 'shared' }),
  'Shared photos could not be loaded.'
)
</script>
