<template>
  <q-page class="an-gallery-page an-search">
    <form class="an-search__form" @submit.prevent="runSearch(query)">
      <label class="an-search__field">
        <q-icon name="search" />
        <input
          v-model="query"
          type="search"
          placeholder="Search photos, people, places"
          enterkeyhint="search"
        />
      </label>
    </form>

    <div class="an-search__chips">
      <button type="button" @click="chip = 'people'">People</button>
      <button type="button" @click="chip = 'places'">Places</button>
      <button type="button" @click="chip = 'years'">Years</button>
    </div>

    <section v-if="gallery.recentSearches.length" class="an-search__recent">
      <h2>Recent searches</h2>
      <button
        v-for="term in gallery.recentSearches"
        :key="term"
        type="button"
        @click="runSearch(term)"
      >
        {{ term }}
      </button>
    </section>
    <p v-else class="an-muted an-search__hint">
      Recent searches will appear here after you look something up.
    </p>

    <p v-if="chip === 'people'" class="an-muted an-search__hint">
      People tagged on photos you can see will show here as search shortcuts.
    </p>
    <p v-else-if="chip === 'places'" class="an-muted an-search__hint">
      Places saved on photos you can see will show here as search shortcuts.
    </p>
    <p v-else-if="chip === 'years'" class="an-muted an-search__hint">
      Years from photo dates will show here as search shortcuts.
    </p>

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
import { ref } from 'vue'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { api, apiErrorMessage, unwrapList } from '@/services/api'
import { useGalleryStore } from '@/stores/gallery'

const gallery = useGalleryStore()
const query = ref('')
const chip = ref('')
const items = ref([])
const loading = ref(false)
const error = ref('')
const searched = ref(false)

async function runSearch(term) {
  query.value = term
  gallery.rememberSearch(term)
  loading.value = true
  error.value = ''
  searched.value = true
  try {
    const { data } = await api.get('/api/photos', {
      params: { q: term || undefined, scope: 'all' }
    })
    items.value = unwrapList(data)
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
  padding: 8px 12px calc(var(--an-tabbar) + 16px);
}

.an-search__field {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 14px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--an-line) 45%, var(--an-surface));
}

.an-search__field input {
  flex: 1;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1.05rem;
  outline: none;
}

.an-search__chips {
  display: flex;
  gap: 8px;
  margin: 12px 0;
}

.an-search__chips button,
.an-search__recent button {
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-terracotta) 14%, transparent);
  color: var(--an-terracotta);
}

.an-search__recent h2 {
  margin: 8px 0;
  font-size: 0.95rem;
}

.an-search__recent {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.an-search__hint {
  margin: 8px 0 16px;
  line-height: 1.5;
}
</style>
