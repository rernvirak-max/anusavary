<template>
  <q-page class="an-gallery-page">
    <PhotoLibrary
      :photos="visibleItems"
      :loading="loading"
      :error="error"
      empty-title="No photos in this library yet"
      empty-body="Photos you own, and photos shared with you, will appear here in a dense grid grouped by date."
      show-memories
      @refresh="() => reload()"
      @load-more="loadMore"
      @retry="retry"
    >
      <template #empty-actions>
        <q-btn
          v-if="auth.canUpload"
          color="primary"
          unelevated
          no-caps
          label="Upload photos"
          @click="uploads.openSheet()"
        />
      </template>
    </PhotoLibrary>
  </q-page>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listPhotos, retryPhoto } from '@/services/photos'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'
import { useUploadStore } from '@/stores/uploads'
import { photoProcessing } from '@/utils/photos'

const auth = useAuthStore()
const gallery = useGalleryStore()
const uploads = useUploadStore()
const route = useRoute()

const items = ref([])
const loading = ref(true)
const error = ref('')
const page = ref(1)
const hasMore = ref(false)
const loadingMore = ref(false)
let pollTimer = 0

const visibleItems = computed(() => {
  if (route.query.view === 'favorites') {
    return items.value.filter(photo => gallery.isFavorite(photo))
  }
  return items.value
})

async function reload(quiet = false) {
  if (!quiet) loading.value = true
  error.value = ''
  page.value = 1
  try {
    const result = await listPhotos({ scope: 'all', page: 1 })
    items.value = result.photos
    hasMore.value = result.hasMore
    page.value = result.page
  } catch (err) {
    if (!quiet) items.value = []
    error.value = apiErrorMessage(err, 'The timeline could not be loaded.')
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (!hasMore.value || loadingMore.value || loading.value) return
  loadingMore.value = true
  try {
    const result = await listPhotos({ scope: 'all', page: page.value + 1 })
    const seen = new Set(
      items.value.map(photo => String(photo.uuid || photo.id))
    )
    items.value = [
      ...items.value,
      ...result.photos.filter(
        photo => !seen.has(String(photo.uuid || photo.id))
      )
    ]
    hasMore.value = result.hasMore
    page.value = result.page
  } catch (err) {
    error.value = apiErrorMessage(err, 'More photos could not be loaded.')
  } finally {
    loadingMore.value = false
  }
}

async function retry(photo) {
  try {
    const updated = await retryPhoto(photo.uuid || photo.id)
    items.value = items.value.map(item =>
      String(item.uuid || item.id) === String(photo.uuid || photo.id)
        ? updated || { ...item, processing_status: 'pending' }
        : item
    )
  } catch (err) {
    error.value = apiErrorMessage(err, 'Processing could not be retried.')
  }
}

function pollProcessing() {
  const waiting = items.value.some(photo =>
    ['pending', 'processing'].includes(photoProcessing(photo))
  )
  if (waiting) reload(true)
}

onMounted(() => {
  reload()
  pollTimer = window.setInterval(pollProcessing, 8000)
})

onUnmounted(() => {
  window.clearInterval(pollTimer)
})
</script>
