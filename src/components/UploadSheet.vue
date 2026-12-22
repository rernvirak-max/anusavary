<template>
  <div
    v-if="uploads.sheetOpen"
    class="an-upload"
    @click.self="uploads.closeSheet()"
  >
    <section class="an-upload__panel" role="dialog" aria-label="Upload photos">
      <div class="an-upload__handle" />
      <header class="an-upload__head">
        <div>
          <h2 class="an-display">Upload</h2>
          <p class="an-upload__private"
            >Private by default. Only you can see these photos until you share
            them.</p
          >
        </div>
        <button
          type="button"
          class="an-upload__close"
          @click="uploads.closeSheet()"
        >
          Close
        </button>
      </header>

      <p v-if="rejectNote" class="an-upload__reject" role="alert">{{
        rejectNote
      }}</p>
      <p v-if="uploads.batchError" class="an-upload__reject" role="alert">{{
        uploads.batchError
      }}</p>

      <div v-if="uploads.authPaused" class="an-upload__auth">
        <p
          >Your session ended. Finished uploads are kept. Sign in to continue
          the rest.</p
        >
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Sign in to continue"
          @click="goLogin"
        />
      </div>

      <div v-if="uploads.items.length" class="an-upload__thumbs">
        <figure
          v-for="item in uploads.items"
          :key="item.id"
          class="an-upload__thumb"
        >
          <img v-if="item.preview" :src="item.preview" :alt="item.name" />
          <span v-else class="an-upload__fallback">{{ item.name }}</span>
          <figcaption>
            <strong>{{ phaseLabel(item) }}</strong>
            <small v-if="item.phase === 'uploading'"
              >{{ item.progress }}%</small
            >
            <small v-else-if="item.message">{{ item.message }}</small>
          </figcaption>
          <span
            v-if="item.phase === 'uploading'"
            class="an-upload__bar"
            :style="{ width: `${item.progress}%` }"
          />
        </figure>
      </div>
      <p v-else class="an-muted"
        >Choose photos to see them here before they upload.</p
      >

      <div v-if="!uploads.summaryOpen" class="an-upload__fields">
        <label>
          Album
          <input
            v-model="uploads.fields.album"
            type="text"
            placeholder="Optional album"
          />
        </label>
        <label>
          People
          <input
            v-model="uploads.fields.people"
            type="text"
            placeholder="Optional names"
          />
        </label>
        <label>
          Place
          <input
            v-model="uploads.fields.place"
            type="text"
            placeholder="Optional place"
          />
        </label>
        <label>
          Approximate date
          <input v-model="uploads.fields.takenStart" type="date" />
        </label>
      </div>

      <div v-if="uploads.summaryOpen" class="an-upload__summary">
        <h3 class="an-display">Upload summary</h3>
        <p>Created {{ uploads.summary.created.length }}</p>
        <p>
          Duplicate {{ uploads.summary.duplicate.length }}
          <span v-for="item in uploads.summary.duplicate" :key="item.id">
            <router-link
              v-if="item.photoId && !item.restore"
              :to="`/photos/${item.photoId}`"
            >
              {{ item.name }}
            </router-link>
            <span v-else>{{ item.name }}</span>
            <small v-if="item.restore"> — In your trash</small>
          </span>
        </p>
        <p>Rejected {{ uploads.summary.rejected.length }}</p>
        <ul>
          <li v-for="item in uploads.summary.rejected" :key="item.id">
            {{ item.name }} — {{ item.message || 'Rejected' }}
          </li>
        </ul>
      </div>

      <div class="an-upload__actions">
        <q-btn
          v-if="canStart"
          color="primary"
          unelevated
          no-caps
          label="Start upload"
          @click="uploads.start()"
        />
        <q-btn
          v-if="uploads.running"
          flat
          no-caps
          label="Cancel"
          @click="uploads.cancel()"
        />
        <q-btn
          v-if="hasRetry"
          flat
          no-caps
          label="Retry failed"
          @click="uploads.retryFailed()"
        />
        <q-btn
          v-if="uploads.summaryOpen"
          flat
          no-caps
          label="Done"
          @click="finish"
        />
        <q-btn flat no-caps label="Add more" @click="$emit('pick')" />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUploadStore } from '@/stores/uploads'

defineEmits(['pick'])

const uploads = useUploadStore()
const router = useRouter()

const rejectNote = computed(() => {
  if (uploads.summaryOpen || uploads.running) return ''
  const rejected = uploads.items.filter(
    item => item.phase === 'rejected' && !item.photoId
  )
  if (!rejected.length) return ''
  return rejected[0].message
})

const canStart = computed(
  () =>
    !uploads.running &&
    !uploads.authPaused &&
    uploads.items.some(item => item.phase === 'selected')
)

const hasRetry = computed(() =>
  uploads.items.some(item => item.phase === 'failed')
)

function phaseLabel(item) {
  if (item.phase === 'selected') return 'Ready'
  if (item.phase === 'queued') return 'Waiting'
  if (item.phase === 'uploading') return 'Uploading'
  if (item.phase === 'created') return 'Created'
  if (item.phase === 'duplicate') return 'Duplicate'
  if (item.phase === 'rejected') return 'Rejected'
  if (item.phase === 'failed') return 'Failed'
  if (item.phase === 'cancelled') return 'Cancelled'
  return item.phase
}

function goLogin() {
  router.push({ name: 'login', query: { redirect: '/timeline' } })
}

function finish() {
  uploads.clearFinished()
}
</script>

<style scoped>
.an-upload {
  position: fixed;
  inset: 0;
  z-index: 6500;
  display: flex;
  align-items: flex-end;
  background: rgba(20, 16, 12, 0.38);
}

.an-upload__panel {
  width: 100%;
  max-height: 88vh;
  overflow: auto;
  padding: 10px 16px calc(18px + var(--an-safe-bottom));
  border-radius: 24px 24px 0 0;
  background: var(--an-surface);
  box-shadow: var(--an-shadow);
}

.an-upload__handle {
  width: 42px;
  height: 5px;
  margin: 4px auto 12px;
  border-radius: 999px;
  background: var(--an-line);
}

.an-upload__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.an-upload__head h2 {
  margin: 0;
}

.an-upload__private {
  margin: 4px 0 0;
  color: var(--an-terracotta);
  font-weight: 600;
}

.an-upload__close {
  flex: 0 0 auto;
  min-height: 40px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-line) 70%, transparent);
  color: inherit;
  font: inherit;
}

.an-upload__thumbs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 14px 0;
}

.an-upload__thumb {
  position: relative;
  margin: 0;
  overflow: hidden;
  border-radius: 12px;
  background: color-mix(in srgb, var(--an-line) 55%, var(--an-paper));
}

.an-upload__thumb img,
.an-upload__fallback {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

.an-upload__fallback {
  display: grid;
  place-items: center;
  padding: 8px;
  font-size: 0.72rem;
  text-align: center;
}

.an-upload__thumb figcaption {
  display: grid;
  padding: 6px;
  font-size: 0.72rem;
}

.an-upload__bar {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 4px;
  background: var(--an-terracotta);
}

.an-upload__fields {
  display: grid;
  gap: 8px;
}

.an-upload__fields label {
  display: grid;
  gap: 4px;
  font-size: 0.85rem;
}

.an-upload__fields input {
  min-height: 42px;
  padding: 0 10px;
  border: 1px solid var(--an-line);
  border-radius: 12px;
  background: var(--an-paper);
  color: inherit;
  font: inherit;
}

.an-upload__reject,
.an-upload__auth {
  margin: 10px 0;
  color: var(--an-terracotta);
}

.an-upload__summary a {
  display: inline-block;
  margin-left: 8px;
}

.an-upload__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

@media (min-width: 820px) {
  .an-upload {
    align-items: center;
    justify-content: center;
  }

  .an-upload__panel {
    width: min(560px, calc(100% - 48px));
    border-radius: 24px;
  }

  .an-upload__thumbs {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
