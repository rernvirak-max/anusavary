<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Find"
      title="Search"
      description="Search captions, stories, file names, people, places and albums. Results only include photos you can see."
    />

    <q-form class="an-search" @submit.prevent="runSearch">
      <q-input
        v-model="query"
        outlined
        clearable
        label="Words to find"
        hint="A name, place, year or phrase from a caption"
      >
        <template #append>
          <q-icon name="search" />
        </template>
      </q-input>
      <div class="an-search__filters">
        <q-input v-model="person" outlined label="Person" />
        <q-input v-model="place" outlined label="Place" />
        <q-input v-model="from" outlined label="From year" />
        <q-input v-model="to" outlined label="To year" />
      </div>
      <div class="an-search__actions">
        <q-btn
          color="primary"
          unelevated
          no-caps
          type="submit"
          label="Search"
        />
        <q-btn flat no-caps label="Clear filters" @click="clearFilters" />
      </div>
    </q-form>

    <PhotoGridSkeleton v-if="loading" />
    <AppEmptyState
      v-else-if="error"
      icon="cloud_off"
      title="Search could not be completed"
      :body="error"
    />
    <AppEmptyState
      v-else-if="!searched"
      icon="search"
      title="Search the archive"
      body="Matching photos will appear here. You can combine words with person, place and year filters."
    />
    <AppEmptyState
      v-else-if="items.length === 0"
      icon="search_off"
      title="Nothing matched"
      body="No photos you can see matched those words and filters. Clear the filters or try a different name, place or year."
    >
      <template #actions>
        <q-btn flat no-caps label="Clear filters" @click="clearFilters" />
      </template>
    </AppEmptyState>
    <div v-else class="an-grid">
      <PhotoTile
        v-for="photo in items"
        :key="photo.id || photo.uuid"
        :src="photo.thumb_url || photo.thumbUrl || ''"
        :label="photo.caption || photo.original_name || 'Photo'"
        :caption="photo.date_label || ''"
        @open="openPhoto(photo)"
      />
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoTile from '@/components/PhotoTile.vue'
import { api, apiErrorMessage, unwrapList } from '@/services/api'

const router = useRouter()
const query = ref('')
const person = ref('')
const place = ref('')
const from = ref('')
const to = ref('')
const items = ref([])
const loading = ref(false)
const error = ref('')
const searched = ref(false)

async function runSearch() {
  loading.value = true
  error.value = ''
  searched.value = true
  try {
    const { data } = await api.get('/api/photos', {
      params: {
        q: query.value || undefined,
        person: person.value || undefined,
        place: place.value || undefined,
        from: from.value || undefined,
        to: to.value || undefined,
        scope: 'all'
      }
    })
    items.value = unwrapList(data)
  } catch (err) {
    items.value = []
    error.value = apiErrorMessage(err, 'Search could not be completed.')
  } finally {
    loading.value = false
  }
}

function clearFilters() {
  query.value = ''
  person.value = ''
  place.value = ''
  from.value = ''
  to.value = ''
  items.value = []
  searched.value = false
  error.value = ''
}

function openPhoto(photo) {
  router.push({
    name: 'photo-detail',
    params: { photoId: photo.uuid || photo.id }
  })
}
</script>

<style scoped>
.an-search {
  display: grid;
  gap: var(--an-space-3);
  margin-bottom: var(--an-space-5);
}

.an-search__filters {
  display: grid;
  gap: var(--an-space-3);
}

@media (min-width: 820px) {
  .an-search__filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .an-search__filters {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.an-search__actions {
  display: flex;
  gap: var(--an-space-2);
}
</style>
