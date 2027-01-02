<template>
  <q-page class="an-gallery-page an-library-page">
    <div class="an-library-page__toolbar an-shell-width">
      <div>
        <p class="an-library-page__eyebrow">Library</p>
        <h1 class="an-display">{{ libraryTitle }}</h1>
      </div>
      <div class="an-pill-scope" role="tablist" aria-label="Library scope">
        <button
          type="button"
          :class="{ 'is-on': scope === 'mine' }"
          @click="setScope('mine')"
        >
          Mine
        </button>
        <button
          type="button"
          :class="{ 'is-on': scope === 'shared' }"
          @click="setScope('shared')"
        >
          Shared
        </button>
        <button
          type="button"
          :class="{ 'is-on': scope === 'all' }"
          @click="setScope('all')"
        >
          All
        </button>
      </div>
    </div>
    <PhotoLibrary
      :photos="visibleItems"
      :loading="loading"
      :loading-more="loadingMore"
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
          @click="uploads.requestPick()"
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

const viewMode = computed(() => {
  if (route.query.view === 'favorites') return 'favorites'
  if (route.query.view === 'hidden') return 'hidden'
  return 'library'
})

const visibleItems = computed(() => {
  if (viewMode.value === 'favorites') {
    return items.value.filter(photo => gallery.isFavorite(photo))
  }
  if (viewMode.value === 'hidden') {
    return items.value.filter(photo => gallery.isHidden(photo))
  }
  return items.value.filter(photo => !gallery.isHidden(photo))
})

const libraryTitle = computed(() => {
  if (viewMode.value === 'favorites') return 'Favorites'
  if (viewMode.value === 'hidden') return 'Hidden'
  return 'Your photos'
})

const emptyTitle = computed(() => {
  if (viewMode.value === 'favorites') return 'No favorites yet'
  if (viewMode.value === 'hidden') return 'Nothing is hidden'
  if (scope.value === 'shared') return 'Nothing has been shared with you yet'
  return 'No photos in this library yet'
})
const emptyBody = computed(() => {
  if (viewMode.value === 'favorites') {
    return 'Tap the heart on a photo to keep it here for quick return visits.'
  }
  if (viewMode.value === 'hidden') {
    return 'Photos you hide leave the main library and appear here until you unhide them.'
  }
  if (scope.value === 'shared') {
    return 'When a family member shares a photo with you, it will appear here.'
  }
  return 'Upload a few photos to start building the family archive.'
})

function setScope(next) {
  scope.value = next
  router.replace({
    name: 'timeline',
    query: { ...route.query, scope: next === 'mine' ? undefined : next }
  })
}

function listParams(pageNumber = 1) {
  const params = { scope: scope.value, page: pageNumber }
  if (viewMode.value === 'favorites') params.favorites = true
  if (viewMode.value === 'hidden') params.hidden = true
  return params
}

async function reload(quiet = false) {
  if (!quiet) loading.value = true
  error.value = ''
  page.value = 1
  try {
    const [result, nextSummary] = await Promise.all([
      listPhotos(listParams(1)),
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
    const result = await listPhotos(listParams(page.value + 1))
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
  () => route.query.view,
  () => reload()
)

watch(
  () => route.query.scope,
  value => {
    const next = ['mine', 'shared', 'all'].includes(value) ? value : 'mine'
    if (scope.value !== next) scope.value = next
  }
)

watch(
  () => uploads.libraryEpoch,
  (value, previous) => {
    if (value && value !== previous) reload(true)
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
.an-library-page__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 16px 14px;
}

.an-library-page__eyebrow {
  margin: 0 0 2px;
  color: var(--an-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.an-library-page__toolbar h1 {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  line-height: 1.05;
}

@media (min-width: 900px) {
  .an-library-page__toolbar {
    padding: 8px 28px 18px;
  }
}
</style>
