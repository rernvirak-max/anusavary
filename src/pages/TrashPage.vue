<template>
  <q-page class="an-gallery-page">
    <PhotoLibrary
      :photos="items"
      :loading="loading"
      :error="error"
      empty-title="Trash is empty"
      empty-body="Photos you delete will appear here with the days left to restore them."
      @refresh="load"
    />
  </q-page>
</template>

<script setup>
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'

const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/trash'),
  'Trash could not be loaded.'
)
</script>
