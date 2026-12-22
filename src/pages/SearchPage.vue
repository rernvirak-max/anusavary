<template>
  <q-page class="an-gallery-page an-search">
    <form class="an-search__form" @submit.prevent="runSearch(query)">
      <label class="an-search__field">
        <q-icon name="search" size="22px" />
        <input
          v-model="query"
          type="search"
          placeholder="Search photos, people, places"
          enterkeyhint="search"
        />
      </label>
    </form>

    <div class="an-search__chips">
      <button
        type="button"
        class="an-chip an-chip--people"
        @click="chip = 'people'"
      >
        <q-icon name="person" /> People
      </button>
      <button
        type="button"
        class="an-chip an-chip--places"
        @click="chip = 'places'"
      >
        <q-icon name="place" /> Places
      </button>
      <button
        type="button"
        class="an-chip an-chip--years"
        @click="chip = 'years'"
      >
        <q-icon name="event" /> Years
      </button>
    </div>

    <section class="an-search__section">
      <h2 class="an-display">Recent searches</h2>
      <div v-if="gallery.recentSearches.length" class="an-search__recent">
        <button
          v-for="term in gallery.recentSearches"
          :key="term"
          type="button"
          @click="runSearch(term)"
        >
          {{ term }}
        </button>
      </div>
      <p v-else class="an-muted">
        Recent searches will appear here after you look something up.
      </p>
    </section>

    <section class="an-search__section">
      <h2 class="an-display">Suggestions</h2>
      <p v-if="chip === 'people'" class="an-muted">
        People tagged on photos you can see will show here as search shortcuts.
      </p>
      <p v-else-if="chip === 'places'" class="an-muted">
        Places saved on photos you can see will show here as search shortcuts.
      </p>
      <p v-else-if="chip === 'years'" class="an-muted">
        Years from photo dates will show here as search shortcuts.
      </p>
      <p v-else class="an-muted">
        Choose People, Places or Years to see shortcuts from photos you can see.
      </p>
    </section>

    <PhotoLibrary
      v-if="searched"
      :photos="items"
      :loading="loading"
      :error="error"
      empty-title="Nothing matched"
      empty-body="No photos you can see matched that search. Try a different name, place or year."
      @refresh="runSearch(query)"
    />
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listPhotos } from '@/services/photos'
import { useGalleryStore } from '@/stores/gallery'

const gallery = useGalleryStore()
const route = useRoute()
const query = ref('')
const chip = ref('')
const items = ref([])
const loading = ref(false)
const error = ref('')
const searched = ref(false)

onMounted(() => {
  if (typeof route.query.q === 'string' && route.query.q) {
    runSearch(route.query.q)
  }
})

async function runSearch(term) {
  query.value = term
  gallery.rememberSearch(term)
  loading.value = true
  error.value = ''
  searched.value = true
  try {
    const text = String(term || '').trim()
    const yearMatch = text.match(/^(\d{4})$/)
    const decadeMatch = text.match(/^(\d{3})0s$/i)
    const result = await listPhotos({
      scope: 'all',
      q: yearMatch || decadeMatch ? undefined : text || undefined,
      year: yearMatch ? Number(yearMatch[1]) : undefined,
      decade: decadeMatch ? Number(`${decadeMatch[1]}0`) : undefined
    })
    items.value = result.photos
  } catch (err) {
    items.value = []
    error.value = apiErrorMessage(err, 'Search could not be completed.')
  } finally {
    loading.value = false
  }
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

.an-search__chips {
  display: flex;
  gap: 8px;
  margin: 14px 0 8px;
  overflow-x: auto;
}

.an-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  color: white;
  font: inherit;
}

.an-chip--people {
  background: #9a4d34;
}

.an-chip--places {
  background: #5d6d4c;
}

.an-chip--years {
  background: #8a6a3b;
}

.an-search__section {
  margin-top: 18px;
}

.an-search__section h2 {
  margin: 0 0 8px;
  font-size: 1.2rem;
}

.an-search__recent {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.an-search__recent button {
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-terracotta) 14%, transparent);
  color: var(--an-terracotta);
}
</style>
