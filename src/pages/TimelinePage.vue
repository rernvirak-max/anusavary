<template>
  <q-page class="an-gallery-page">
    <PhotoLibrary
      :photos="items"
      :loading="loading"
      :error="error"
      empty-title="No photos in this library yet"
      empty-body="Photos you own, and photos shared with you, will appear here in a dense grid grouped by date."
      show-memories
      @refresh="load"
    >
      <template #empty-actions>
        <q-btn
          v-if="auth.canUpload"
          color="primary"
          unelevated
          no-caps
          to="/upload"
          label="Upload photos"
        />
      </template>
    </PhotoLibrary>
  </q-page>
</template>

<script setup>
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/photos', { scope: 'all' }),
  'The timeline could not be loaded.'
)
</script>
