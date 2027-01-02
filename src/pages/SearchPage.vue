<template>
  <q-page class="an-gallery-page an-search">
    <div class="an-search__intro an-shell-width">
      <p class="an-search__eyebrow">Find</p>
      <h1 class="an-display">Search</h1>
      <p class="an-muted">Captions, years, albums, and library scope.</p>
    </div>

    <form class="an-search__form an-shell-width" @submit.prevent="runSearch">
      <label class="an-search__field">
        <q-icon name="search" size="18px" />
        <input
          v-model="query"
          type="search"
          placeholder="Search captions and names"
          enterkeyhint="search"
        />
      </label>
    </form>

    <div class="an-group an-shell-width an-search__filters">
      <button type="button" class="an-group__row" @click="yearSheet = 'from'">
        <span>From year</span>
        <span class="an-search__value">{{ fromYear || 'Any' }}</span>
      </button>
      <button type="button" class="an-group__row" @click="yearSheet = 'to'">
        <span>To year</span>
        <span class="an-search__value">{{ toYear || 'Any' }}</span>
      </button>
      <button type="button" class="an-group__row" @click="albumSheet = true">
        <span>Album</span>
        <span class="an-search__value">{{ albumLabel }}</span>
      </button>
    </div>

    <div
      class="an-pill-scope an-search__scope an-shell-width"
      role="tablist"
      aria-label="Library"
    >
      <button
        type="button"
        :class="{ 'is-on': scope === 'all' }"
        @click="scope = 'all'"
      >
        All
      </button>
      <button
        type="button"
        :class="{ 'is-on': scope === 'mine' }"
        @click="scope = 'mine'"
      >
        Mine
      </button>
      <button
        type="button"
        :class="{ 'is-on': scope === 'shared' }"
        @click="scope = 'shared'"
      >
        Shared
      </button>
    </div>

    <section v-if="!searched" class="an-search__suggest">
      <h2>Recent searches</h2>
      <div v-if="gallery.recentSearches.length" class="an-group">
        <button
          v-for="term in gallery.recentSearches"
          :key="term"
          type="button"
          class="an-group__row"
          @click="query = term"
        >
          {{ term }}
        </button>
      </div>
      <p v-else class="an-muted">Recent searches will appear here.</p>
      <h2>Years</h2>
      <div v-if="yearSuggestions.length" class="an-group">
        <button
          v-for="year in yearSuggestions"
          :key="year"
          type="button"
          class="an-group__row"
          @click="chooseSuggestionYear(year)"
        >
          <span>{{ year }}</span>
        </button>
      </div>
      <p v-else class="an-muted"
        >Years from photos you can see will appear here.</p
      >
    </section>

    <PhotoLibrary
      v-if="searched"
      :show-date-headers="items.length > 6"
      :photos="items"
      :loading="loading"
      :loading-more="loadingMore"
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

    <Teleport to="body">
      <div v-if="yearSheet" class="an-picker" @click.self="yearSheet = ''">
        <section
          class="an-picker__panel"
          role="dialog"
          aria-label="Choose year"
        >
          <div class="an-picker__handle" />
          <header>
            <button type="button" @click="yearSheet = ''">Cancel</button>
            <strong>{{
              yearSheet === 'from' ? 'From year' : 'To year'
            }}</strong>
            <button type="button" @click="clearYear">Any</button>
          </header>
          <div class="an-picker__wheel">
            <button
              v-for="year in years"
              :key="year"
              type="button"
              :class="{ 'is-on': selectedYear === year }"
              @click="chooseYear(year)"
            >
              {{ year }}
            </button>
          </div>
        </section>
      </div>
      <div v-if="albumSheet" class="an-picker" @click.self="albumSheet = false">
        <section
          class="an-picker__panel"
          role="dialog"
          aria-label="Choose album"
        >
          <div class="an-picker__handle" />
          <header>
            <button type="button" @click="albumSheet = false">Cancel</button>
            <strong>Album</strong>
            <span />
          </header>
          <div class="an-group an-picker__list">
            <button
              type="button"
              class="an-group__row"
              @click="chooseAlbum('')"
            >
              <span>All albums</span>
              <q-icon v-if="!album" name="check" color="primary" />
            </button>
            <button
              v-for="item in albums"
              :key="item.id"
              type="button"
              class="an-group__row"
              @click="chooseAlbum(item.id)"
            >
              <span>{{ item.name }}</span>
              <q-icon
                v-if="String(album) === String(item.id)"
                name="check"
                color="primary"
              />
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listAlbums } from '@/services/albums'
import { listPhotos, timelineSummary } from '@/services/photos'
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
const yearSheet = ref('')
const albumSheet = ref(false)
const yearSuggestions = ref([])
const years = Array.from({ length: 90 }, (_, index) => 2026 - index)
let debounceTimer = 0

const albumLabel = computed(() => {
  const match = albums.value.find(
    item => String(item.id) === String(album.value)
  )
  return match?.name || 'All albums'
})

const selectedYear = computed(() =>
  Number(yearSheet.value === 'from' ? fromYear.value : toYear.value)
)

onMounted(async () => {
  if (typeof route.query.q === 'string' && route.query.q) {
    query.value = route.query.q
  }
  try {
    albums.value = await listAlbums()
  } catch {
    albums.value = []
  }
  try {
    const summary = await timelineSummary('all')
    yearSuggestions.value = [...summary.years]
      .map(row => row.year)
      .sort((a, b) => b - a)
  } catch {
    yearSuggestions.value = []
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

function chooseYear(year) {
  if (yearSheet.value === 'from') fromYear.value = String(year)
  else toYear.value = String(year)
  yearSheet.value = ''
}

function clearYear() {
  if (yearSheet.value === 'from') fromYear.value = ''
  else toYear.value = ''
  yearSheet.value = ''
}

function chooseAlbum(id) {
  album.value = id
  albumSheet.value = false
}

function chooseSuggestionYear(year) {
  fromYear.value = String(year)
  toYear.value = String(year)
}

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
  padding: 0 0 calc(var(--an-tabbar) + 72px);
}

.an-search__intro,
.an-search__form,
.an-search__filters,
.an-search__scope {
  padding-left: 16px;
  padding-right: 16px;
}

.an-search__intro {
  padding-top: 8px;
  padding-bottom: 12px;
}

.an-search__eyebrow {
  margin: 0 0 2px;
  color: var(--an-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.an-search__intro h1 {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  line-height: 1.05;
}

.an-search__intro p {
  margin: 6px 0 0;
}

.an-search__form {
  margin-bottom: 12px;
}

.an-search__field {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 16px;
  border-radius: 999px;
  background: var(--an-glass-strong);
  color: var(--an-muted);
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
}

.an-search__field input {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  font-size: 1rem;
  outline: none;
}

.an-search__value {
  color: var(--an-muted);
}

.an-search__scope {
  margin: 8px 0 12px;
}

.an-search__filters {
  margin: 0 auto 4px;
}

.an-search__suggest {
  padding: 8px 0 16px;
}

.an-search__suggest h2 {
  margin: 16px 16px 8px;
  font-family: var(--an-font-display);
  font-size: 1.25rem;
}

.an-search__suggest p {
  margin: 0 16px;
}

.an-picker {
  position: fixed;
  inset: 0;
  z-index: 7600;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
}

.an-picker__panel {
  width: 100%;
  max-height: 70vh;
  overflow: hidden;
  border-radius: 28px 28px 0 0;
  background: var(--an-glass-strong);
  backdrop-filter: var(--an-blur);
}

.an-picker__handle {
  width: 36px;
  height: 5px;
  margin: 8px auto 0;
  border-radius: 999px;
  background: var(--an-line);
}

.an-picker header {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 8px 16px;
}

.an-picker header button {
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  font-weight: 600;
}

.an-picker header button:last-child {
  justify-self: end;
}

.an-picker__wheel {
  max-height: 240px;
  overflow: auto;
  margin: 0 16px 16px;
  border-radius: 18px;
  background: var(--an-row);
  scroll-snap-type: y mandatory;
}

.an-picker__wheel button {
  display: block;
  width: 100%;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 20px;
  scroll-snap-align: center;
}

.an-picker__wheel button.is-on {
  color: var(--an-ink);
  font-weight: 700;
}

.an-picker__list {
  margin-bottom: calc(16px + var(--an-safe-bottom));
}

@media (min-width: 900px) {
  .an-search__intro,
  .an-search__form,
  .an-search__filters,
  .an-search__scope {
    padding-left: 28px;
    padding-right: 28px;
  }

  .an-picker {
    align-items: center;
    padding: 24px;
  }

  .an-picker__panel {
    width: min(420px, 100%);
    border-radius: 28px;
  }

  .an-picker__handle {
    display: none;
  }
}
</style>
