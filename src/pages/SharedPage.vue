<template>
  <q-page class="an-gallery-page an-shared">
    <div class="an-shared__intro an-shell-width">
      <p class="an-shared__eyebrow">Family</p>
      <h1 class="an-display">Shared with you</h1>
      <p class="an-muted">
        Photos other family members chose to share. Their private photos stay
        hidden.
      </p>
    </div>
    <PhotoLibrary
      :photos="items"
      :loading="loading"
      :error="error"
      empty-title="Nothing has been shared with you yet"
      empty-body="When a family member shares a photo with you, it will appear here."
      @refresh="load"
    />
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import PhotoLibrary from '@/components/PhotoLibrary.vue'
import { apiErrorMessage } from '@/services/api'
import { listPhotos } from '@/services/photos'

const items = ref([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await listPhotos({ scope: 'shared' })
    items.value = result.photos
  } catch (err) {
    items.value = []
    error.value = apiErrorMessage(err, 'Shared photos could not be loaded.')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.an-shared__intro {
  padding: 8px 16px 14px;
}

.an-shared__eyebrow {
  margin: 0 0 2px;
  color: var(--an-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.an-shared__intro h1 {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  line-height: 1.05;
}

.an-shared__intro p {
  margin: 6px 0 0;
  max-width: 36rem;
}

@media (min-width: 900px) {
  .an-shared__intro {
    padding: 8px 28px 18px;
  }
}
</style>
