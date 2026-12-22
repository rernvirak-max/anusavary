<template>
  <q-page class="an-gallery-page an-page">
    <AppPageHeader
      eyebrow="Add"
      title="Upload"
      description="Add scans and phone photos to your library. New uploads stay Private until you share them."
    />

    <section
      class="an-drop an-surface"
      @dragover.prevent
      @drop.prevent="onDrop"
    >
      <q-icon name="upload_file" size="36px" />
      <h2 class="an-display an-drop__title">Drop photos here</h2>
      <p class="an-muted">
        JPEG, PNG, HEIC, TIFF and WebP, up to 50 MB each. On a phone, use the
        picker to choose photos from the camera roll.
      </p>
      <q-btn
        color="primary"
        unelevated
        no-caps
        label="Choose photos"
        @click="fileInput?.click()"
      />
      <input
        ref="fileInput"
        class="hidden"
        type="file"
        accept="image/jpeg,image/png,image/heic,image/tiff,image/webp,.jpg,.jpeg,.png,.heic,.tif,.tiff,.webp"
        multiple
        @change="onPick"
      />
    </section>

    <AppEmptyState
      v-if="files.length === 0"
      class="q-mt-md"
      icon="photo_library"
      title="No photos in this batch"
      body="Chosen files will appear here with their own progress. A failed file can be retried without stopping the rest of the batch."
    />

    <q-list v-else bordered class="an-surface q-mt-md">
      <q-item v-for="file in files" :key="file.id">
        <q-item-section>
          <q-item-label>{{ file.name }}</q-item-label>
          <q-item-label caption>{{ file.status }}</q-item-label>
        </q-item-section>
        <q-item-section side>
          <q-btn
            v-if="file.status === 'Failed'"
            flat
            no-caps
            label="Retry"
            @click="uploadOne(file)"
          />
        </q-item-section>
      </q-item>
    </q-list>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import { api, apiErrorMessage, ensureCsrf } from '@/services/api'
import { useDropStore } from '@/stores/drop'

const drop = useDropStore()
const fileInput = ref(null)
const files = ref([])

onMounted(() => {
  const pending = drop.take()
  if (pending.length) addFiles(pending)
})
const allowed = [
  'image/jpeg',
  'image/png',
  'image/heic',
  'image/tiff',
  'image/webp'
]
const maxBytes = 50 * 1024 * 1024

function addFiles(list) {
  for (const file of list) {
    const tooBig = file.size > maxBytes
    const badType = file.type && !allowed.includes(file.type)
    files.value.push({
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      file,
      status: tooBig
        ? 'Rejected: larger than 50 MB'
        : badType
          ? 'Rejected: use JPEG, PNG, HEIC, TIFF or WebP'
          : 'Ready'
    })
  }
  files.value
    .filter(item => item.status === 'Ready')
    .forEach(item => uploadOne(item))
}

function onPick(event) {
  addFiles(event.target.files || [])
  event.target.value = ''
}

function onDrop(event) {
  addFiles(event.dataTransfer?.files || [])
}

async function uploadOne(item) {
  item.status = 'Uploading'
  try {
    await ensureCsrf()
    const body = new FormData()
    body.append('file', item.file)
    await api.post('/api/uploads', body)
    item.status = 'Uploaded'
  } catch (err) {
    item.status = `Failed: ${apiErrorMessage(err, 'Upload failed')}`
  }
}
</script>

<style scoped>
.an-drop {
  display: grid;
  justify-items: center;
  gap: var(--an-space-3);
  padding: var(--an-space-5) var(--an-space-4);
  text-align: center;
}

.an-drop h2,
.an-drop__title {
  margin: 0;
  font-size: clamp(1.4rem, 4vw, 2rem);
}

.hidden {
  display: none;
}
</style>
