<template>
  <q-page class="an-gallery-page">
    <div class="an-scope" role="tablist" aria-label="Library">
      <button
        type="button"
        :class="{ 'is-on': scope === 'mine' }"
        @click="setScope('mine')"
      >
        My photos
      </button>
      <button
        type="button"
        :class="{ 'is-on': scope === 'shared' }"
        @click="setScope('shared')"
      >
        Shared with me
      </button>
      <button
        type="button"
        :class="{ 'is-on': scope === 'all' }"
        @click="setScope('all')"
      >
        All
      </button>
    </div>
    <PhotoLibrary
      :photos="visibleItems"
      :loading="loading"
      :error="error"
      :empty-title="emptyTitle"
      :empty-body="emptyBody"
      :show-memories="false"
      :show-density="true"
      :summary="summary"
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
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listPhotos, retryPhoto, timelineSummary } from '@/services/photos'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'
import { useUploadStore } from '@/stores/uploads'
import { photoProcessing } from '@/utils/photos'

const auth = useAuthStore()
const gallery = useGalleryStore()
const uploads = useUploadStore()
const route = useRoute()
const router = useRouter()

const items = ref([])
const loading = ref(true)
const error = ref('')
const page = ref(1)
const hasMore = ref(false)
const loadingMore = ref(false)
const scope = ref(
  ['mine', 'shared', 'all'].includes(route.query.scope)
    ? route.query.scope
    : 'mine'
)
const summary = ref(null)
let pollTimer = 0

const visibleItems = computed(() => {
  if (route.query.view === 'favorites') {
    return items.value.filter(photo => gallery.isFavorite(photo))
  }
  return items.value
})

const emptyTitle = computed(() =>
  scope.value === 'shared'
    ? 'Nothing has been shared with you yet'
    : 'No photos in this library yet'
)
const emptyBody = computed(() =>
  scope.value === 'shared'
    ? 'When a family member shares a photo with you, it will appear here.'
    : 'Photos in this library will appear here, grouped by year.'
)

function setScope(next) {
  scope.value = next
  router.replace({
    name: 'timeline',
    query: { ...route.query, scope: next === 'mine' ? undefined : next }
  })
}

async function reload(quiet = false) {
  if (!quiet) loading.value = true
  error.value = ''
  page.value = 1
  try {
    const [result, nextSummary] = await Promise.all([
      listPhotos({ scope: scope.value, page: 1 }),
      timelineSummary(scope.value).catch(() => null)
    ])
    items.value = result.photos
    hasMore.value = result.hasMore
    page.value = result.page
    summary.value = nextSummary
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
    const result = await listPhotos({
      scope: scope.value,
      page: page.value + 1
    })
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

watch(scope, () => reload())

watch(
  () => route.query.scope,
  value => {
    const next = ['mine', 'shared', 'all'].includes(value) ? value : 'mine'
    if (scope.value !== next) scope.value = next
  }
)

onMounted(() => {
  reload()
  pollTimer = window.setInterval(pollProcessing, 8000)
})

onUnmounted(() => {
  window.clearInterval(pollTimer)
})
</script>

<style scoped>
.an-scope {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 2px;
  margin: 0 16px 8px;
  padding: 2px;
  border-radius: 8px;
  background: var(--an-fill);
}

.an-scope button {
  min-height: 28px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
}

.an-scope button.is-on {
  background: var(--an-paper);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

@media (min-width: 820px) {
  .an-scope {
    display: none;
  }
}
</style>
