<template>
  <q-page class="an-gallery-page an-search">
    <form class="an-search__form" @submit.prevent="runSearch">
      <label class="an-search__field">
        <q-icon name="search" size="22px" />
        <input
          v-model="query"
          type="search"
          placeholder="Search photos"
          enterkeyhint="search"
        />
      </label>
    </form>

    <div class="an-search__filters">
      <label>
        From year
        <input v-model="fromYear" type="number" min="1850" max="2100" />
      </label>
      <label>
        To year
        <input v-model="toYear" type="number" min="1850" max="2100" />
      </label>
      <label>
        Album
        <select v-model="album">
          <option value="">All albums</option>
          <option v-for="item in albums" :key="item.id" :value="item.id">
            {{ item.name }}
          </option>
        </select>
      </label>
      <label>
        Library
        <select v-model="scope">
          <option value="all">All</option>
          <option value="mine">My photos</option>
          <option value="shared">Shared with me</option>
        </select>
      </label>
    </div>

    <PhotoLibrary
      v-if="searched"
      :photos="items"
      :loading="loading"
      :error="error"
      empty-title="Nothing matched"
      empty-body="No photos you can see matched these filters."
      @refresh="runSearch"
      @load-more="loadMore"
    >
      <template #empty-actions>
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Clear filters"
          @click="clearFilters"
        />
      </template>
    </PhotoLibrary>
  </q-page>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listAlbums } from '@/services/albums'
import { listPhotos } from '@/services/photos'
import { useGalleryStore } from '@/stores/gallery'

const gallery = useGalleryStore()
const route = useRoute()
const query = ref('')
const fromYear = ref('')
const toYear = ref('')
const album = ref('')
const scope = ref('all')
const albums = ref([])
const items = ref([])
const loading = ref(false)
const error = ref('')
const searched = ref(false)
const page = ref(1)
const hasMore = ref(false)
const loadingMore = ref(false)
let debounceTimer = 0

onMounted(async () => {
  if (typeof route.query.q === 'string' && route.query.q) {
    query.value = route.query.q
  }
  try {
    albums.value = await listAlbums()
  } catch {
    albums.value = []
  }
  if (query.value) runSearch()
})

watch([query, fromYear, toYear, album, scope], () => {
  window.clearTimeout(debounceTimer)
  debounceTimer = window.setTimeout(() => {
    if (
      query.value.trim() ||
      fromYear.value ||
      toYear.value ||
      album.value ||
      scope.value !== 'all'
    ) {
      runSearch()
    }
  }, 300)
})

async function runSearch() {
  const term = query.value.trim()
  if (term) gallery.rememberSearch(term)
  loading.value = true
  error.value = ''
  searched.value = true
  try {
    const result = await listPhotos({
      scope: scope.value,
      page: 1,
      q: term || undefined,
      fromYear: fromYear.value || undefined,
      toYear: toYear.value || undefined,
      album: album.value || undefined
    })
    items.value = result.photos
    page.value = result.page
    hasMore.value = result.hasMore
  } catch (err) {
    items.value = []
    error.value = apiErrorMessage(err, 'Search could not be completed.')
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
      page: page.value + 1,
      q: query.value.trim() || undefined,
      fromYear: fromYear.value || undefined,
      toYear: toYear.value || undefined,
      album: album.value || undefined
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
    page.value = result.page
    hasMore.value = result.hasMore
  } catch (err) {
    error.value = apiErrorMessage(err, 'More photos could not be loaded.')
  } finally {
    loadingMore.value = false
  }
}

function clearFilters() {
  query.value = ''
  fromYear.value = ''
  toYear.value = ''
  album.value = ''
  scope.value = 'all'
  items.value = []
  searched.value = false
  error.value = ''
}
</script>

<style scoped>
.an-search {
  padding: 8px 16px calc(var(--an-tabbar) + 16px);
}

.an-search__field {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 56px;
  padding: 0 16px;
  border-radius: 18px;
  background: var(--an-surface);
  box-shadow: var(--an-shadow);
}

.an-search__field input {
  flex: 1;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1.08rem;
  outline: none;
}

.an-search__filters {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 12px 0;
}

.an-search__filters label {
  display: grid;
  gap: 4px;
  color: var(--an-muted);
  font-size: 0.82rem;
}

.an-search__filters input,
.an-search__filters select {
  min-height: 44px;
  padding: 0 10px;
  border: 1px solid var(--an-line);
  border-radius: 12px;
  background: var(--an-paper);
  color: var(--an-ink);
  font: inherit;
}

@media (min-width: 820px) {
  .an-search__filters {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
