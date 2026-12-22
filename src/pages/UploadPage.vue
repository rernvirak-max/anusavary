<template>
  <q-page class="an-gallery-page">
    <AppEmptyState
      title="Choose photos to upload"
      body="The upload sheet opens from the + button, the Upload button, or by dropping files on the window. JPEG, PNG, HEIC, TIFF and WebP, up to 50 MB each."
    >
      <template #actions>
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Choose photos"
          @click="uploads.openSheet()"
        />
      </template>
    </AppEmptyState>
  </q-page>
</template>

<script setup>
import { onMounted } from 'vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import { useDropStore } from '@/stores/drop'
import { useUploadStore } from '@/stores/uploads'

const drop = useDropStore()
const uploads = useUploadStore()

onMounted(async () => {
  const pending = drop.take()
  if (pending.length) await uploads.addFiles(pending)
  else uploads.openSheet()
})
</script>
