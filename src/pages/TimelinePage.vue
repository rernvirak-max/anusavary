<template>
  <q-page class="an-gallery-page">
    <PhotoLibrary
      :photos="visibleItems"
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
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'

const auth = useAuthStore()
const gallery = useGalleryStore()
const route = useRoute()
const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/photos', { scope: 'all' }),
  'The timeline could not be loaded.'
)

const visibleItems = computed(() => {
  if (route.query.view === 'favorites') {
    return items.value.filter(photo => gallery.isFavorite(photo))
  }
  return items.value
})
</script>
