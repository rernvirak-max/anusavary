<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Library"
      title="Timeline"
      description="Photos you can see, grouped by year. Undated photos will sit in their own group at the end."
    >
      <template #actions>
        <q-btn
          v-if="auth.canUpload"
          color="primary"
          unelevated
          no-caps
          to="/upload"
          label="Upload"
        />
      </template>
    </AppPageHeader>

    <q-btn-toggle
      v-model="scope"
      class="q-mb-md"
      unelevated
      no-caps
      toggle-color="primary"
      :options="scopeOptions"
      @update:model-value="load"
    />

    <PhotoGridSkeleton v-if="loading" />
    <AppEmptyState
      v-else-if="error"
      icon="cloud_off"
      title="The timeline could not be loaded"
      :body="error"
    >
      <template #actions>
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Try again"
          @click="load"
        />
      </template>
    </AppEmptyState>
    <AppEmptyState
      v-else-if="items.length === 0"
      title="No photos in this view yet"
      body="Photos you own, and photos shared with you, will appear here grouped by year. Upload scans or phone photos to start the archive."
    >
      <template #actions>
        <q-btn
          v-if="auth.canUpload"
          color="primary"
          unelevated
          no-caps
          to="/upload"
          label="Upload photos"
        />
      </template>
    </AppEmptyState>
    <div v-else class="an-grid">
      <PhotoTile
        v-for="photo in items"
        :key="photo.id || photo.uuid"
        :src="photo.thumb_url || photo.thumbUrl || ''"
        :label="photo.caption || photo.original_name || 'Photo'"
        :caption="photo.date_label || photo.caption || ''"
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
import { getJson, useArchiveList } from '@/composables/useArchiveList'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const scope = ref('all')
const scopeOptions = [
  { label: 'All I can see', value: 'all' },
  { label: 'My photos', value: 'mine' },
  { label: 'Shared with me', value: 'shared' }
]

const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/photos', { scope: scope.value }),
  'The timeline could not be loaded.'
)

function openPhoto(photo) {
  router.push({
    name: 'photo-detail',
    params: { photoId: photo.uuid || photo.id }
  })
}
</script>
