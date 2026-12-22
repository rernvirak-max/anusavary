<template>
  <q-page class="an-page">
    <AppPageHeader
      eyebrow="Library"
      title="Shared with me"
      description="Photos and albums other family members have shared with you, specifically or with the whole family."
    />

    <PhotoGridSkeleton v-if="loading" />
    <AppEmptyState
      v-else-if="error"
      icon="cloud_off"
      title="Shared photos could not be loaded"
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
      icon="group"
      title="Nothing has been shared with you yet"
      body="When a family member shares a photo or album with you, it will appear here. Other people’s private photos stay hidden."
    />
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
import { useRouter } from 'vue-router'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import PhotoGridSkeleton from '@/components/PhotoGridSkeleton.vue'
import PhotoTile from '@/components/PhotoTile.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'

const router = useRouter()
const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/photos', { scope: 'shared' }),
  'Shared photos could not be loaded.'
)

function openPhoto(photo) {
  router.push({
    name: 'photo-detail',
    params: { photoId: photo.uuid || photo.id }
  })
}
</script>
