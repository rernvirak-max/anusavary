<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Library"
      title="Trash"
      description="Photos you delete stay here for 30 days so you can restore them. After that they are permanently removed."
    />

    <PhotoGridSkeleton v-if="loading" />
    <AppEmptyState
      v-else-if="error"
      icon="cloud_off"
      title="Trash could not be loaded"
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
      icon="delete"
      title="Trash is empty"
      body="Photos you delete will appear here with the days left to restore them. Emptying trash early will ask you to confirm."
    />
    <div v-else class="an-grid">
      <PhotoTile
        v-for="photo in items"
        :key="photo.id || photo.uuid"
        :src="photo.thumb_url || photo.thumbUrl || ''"
        :label="photo.caption || photo.original_name || 'Photo'"
        :caption="photo.days_left != null ? `${photo.days_left} days left` : ''"
        @open="openPhoto(photo)"
      />
    </div>
  </q-page>
</template>

<script setup>
import { useRouter } from 'vue-router'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoTile from '@/components/PhotoTile.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'

const router = useRouter()
const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/trash'),
  'Trash could not be loaded.'
)

function openPhoto(photo) {
  router.push({
    name: 'photo-detail',
    params: { photoId: photo.uuid || photo.id }
  })
}
</script>
