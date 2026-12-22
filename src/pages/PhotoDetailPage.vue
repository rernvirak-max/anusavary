<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Photo"
      title="Photo detail"
      description="The web-size image, date, caption, people, place and original download will show here."
    />

    <div v-if="loading" class="an-detail">
      <div class="an-skeleton an-detail__stage" />
      <div class="an-detail__meta">
        <div class="an-skeleton an-detail__line" />
        <div class="an-skeleton an-detail__line" />
        <div class="an-skeleton an-detail__line an-detail__line--short" />
      </div>
    </div>

    <AppEmptyState
      v-else-if="error"
      icon="hide_image"
      title="This photo is not available"
      :body="error"
    >
      <template #actions>
        <q-btn flat no-caps to="/timeline" label="Back to timeline" />
      </template>
    </AppEmptyState>

    <article v-else-if="photo" class="an-detail">
      <div class="an-detail__stage an-surface">
        <img
          v-if="webSrc"
          :src="webSrc"
          :alt="photo.caption || photo.original_name || 'Photo'"
        />
        <p v-else class="an-muted">
          The web-size image will appear here after processing.
        </p>
      </div>
      <div class="an-detail__meta an-surface">
        <p><strong>Date</strong> {{ photo.date_label || 'Unknown' }}</p>
        <p><strong>Caption</strong> {{ photo.caption || 'No caption yet' }}</p>
        <p><strong>People</strong> {{ peopleLabel }}</p>
        <p
          ><strong>Place</strong>
          {{ photo.place?.name || photo.place_name || 'No place yet' }}</p
        >
        <p class="an-muted">{{
          photo.story || 'A longer story can be written here.'
        }}</p>
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Download original"
          :href="originalHref"
          target="_blank"
        />
      </div>
    </article>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import { api, apiBaseUrl, apiErrorMessage, unwrapRecord } from '@/services/api'

const route = useRoute()
const loading = ref(true)
const error = ref('')
const photo = ref(null)

const webSrc = computed(
  () =>
    photo.value?.web_url || photo.value?.webUrl || photo.value?.thumb_url || ''
)

const peopleLabel = computed(() => {
  const people = photo.value?.people
  if (!Array.isArray(people) || people.length === 0)
    return 'No people tagged yet'
  return people.map(person => person.name).join(', ')
})

const originalHref = computed(() => {
  const id = photo.value?.uuid || photo.value?.id || route.params.photoId
  return `${apiBaseUrl}/api/photos/${id}/original`
})

onMounted(async () => {
  try {
    const { data } = await api.get(`/api/photos/${route.params.photoId}`)
    photo.value = unwrapRecord(data)
    if (!photo.value) {
      error.value =
        'Open a photo from the timeline to see its date, caption, people and place.'
    }
  } catch (err) {
    if (err?.response?.status === 404) {
      error.value =
        'Open a photo from the timeline to see its date, caption, people, place and original download. This photo may have been removed, or you may not have access.'
    } else {
      error.value = apiErrorMessage(
        err,
        'This photo could not be loaded. Try again from the timeline.'
      )
    }
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.an-detail {
  display: grid;
  gap: var(--an-space-4);
}

@media (min-width: 1024px) {
  .an-detail {
    grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
    align-items: start;
  }
}

.an-detail__stage {
  min-height: 280px;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.an-detail__stage img {
  width: 100%;
  display: block;
}

.an-detail__meta {
  padding: var(--an-space-5);
  display: grid;
  gap: var(--an-space-3);
}

.an-detail__line {
  height: 18px;
}

.an-detail__line--short {
  width: 60%;
}
</style>
