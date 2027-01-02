<template>
  <div
    v-if="uploads.sheetOpen"
    class="an-upload"
    @click.self="uploads.closeSheet()"
  >
    <section
      class="an-upload__panel"
      role="dialog"
      aria-modal="true"
      aria-label="Upload photos"
    >
      <div class="an-upload__handle" aria-hidden="true" />
      <header class="an-upload__nav">
        <button type="button" class="an-upload__nav-btn" @click="onCancel">
          Cancel
        </button>
        <strong>Upload</strong>
        <button
          type="button"
          class="an-upload__nav-btn an-upload__nav-btn--primary"
          :disabled="navActionDisabled"
          @click="onNavAction"
        >
          {{ navActionLabel }}
        </button>
      </header>

      <div class="an-upload__body">
        <p v-if="!uploads.summaryOpen" class="an-upload__private">
          <q-icon name="lock" size="14px" />
          Private by default. Photos and videos stay private until you share
          them. Large files upload in chunks with pause and resume.
        </p>
        <p
          v-if="uploads.running || uploads.speedLabel"
          class="an-upload__stats"
        >
          {{ uploads.overallProgress }}%
          <template v-if="uploads.speedLabel">
            · {{ uploads.speedLabel }}
          </template>
          <template v-if="uploads.etaLabel"> · {{ uploads.etaLabel }}</template>
        </p>

        <p v-if="rejectNote" class="an-upload__reject" role="alert">{{
          rejectNote
        }}</p>
        <p v-if="uploads.batchError" class="an-upload__reject" role="alert">{{
          uploads.batchError
        }}</p>

        <div v-if="uploads.authPaused" class="an-upload__auth">
          <p>
            Your session ended. Finished uploads are kept. Sign in to continue
            the rest.
          </p>
          <button type="button" class="an-upload__text-btn" @click="goLogin">
            Sign in to continue
          </button>
        </div>

        <div v-if="uploads.summaryOpen" class="an-upload__result">
          <div class="an-upload__check" aria-hidden="true">
            <q-icon name="check" size="36px" />
          </div>
          <h2>{{ resultTitle }}</h2>
          <div class="an-group an-upload__counts">
            <div
              v-for="row in countRows"
              :key="row.key"
              class="an-group__row"
              :class="{ 'is-zero': row.count === 0 }"
            >
              <span>{{ row.label }}</span>
              <span>{{ row.count }}</span>
            </div>
          </div>
          <ul v-if="uploads.summary.duplicate.length" class="an-upload__notes">
            <li v-for="item in uploads.summary.duplicate" :key="item.id">
              <router-link
                v-if="item.photoId && !item.restore"
                :to="`/photos/${item.photoId}`"
              >
                {{ item.name }}
              </router-link>
              <span v-else>{{ item.name }}</span>
              <small v-if="item.restore"> — In your trash</small>
            </li>
          </ul>
          <ul v-if="uploads.summary.rejected.length" class="an-upload__notes">
            <li v-for="item in uploads.summary.rejected" :key="item.id">
              {{ item.name }} — {{ item.message || 'Rejected' }}
            </li>
          </ul>
        </div>

        <template v-else>
          <div class="an-upload__grid">
            <figure
              v-for="item in uploads.items"
              :key="item.id"
              class="an-upload__tile"
            >
              <img v-if="item.preview" :src="item.preview" :alt="item.name" />
              <span v-else class="an-upload__fallback">{{ item.name }}</span>
              <button
                v-if="badgeFor(item)"
                type="button"
                class="an-upload__badge"
                :class="`an-upload__badge--${badgeFor(item).tone}`"
                :aria-label="badgeFor(item).label"
                @click="onBadgeTap(item)"
              >
                <span
                  v-if="item.phase === 'uploading' || item.phase === 'paused'"
                  class="an-upload__ring"
                  :style="{ '--p': item.progress }"
                />
                <q-icon
                  v-else-if="item.phase === 'created'"
                  name="check"
                  size="14px"
                />
                <span v-else>{{ badgeFor(item).text }}</span>
              </button>
              <div v-if="itemControls(item).length" class="an-upload__controls">
                <button
                  v-for="action in itemControls(item)"
                  :key="action.id"
                  type="button"
                  @click="action.run()"
                >
                  {{ action.label }}
                </button>
              </div>
              <p v-if="openReasonId === item.id" class="an-upload__reason">
                {{ item.message || 'Upload failed.' }}
              </p>
            </figure>
            <button
              v-if="!uploads.running"
              type="button"
              class="an-upload__add"
              aria-label="Add more photos"
              @click="$emit('pick')"
            >
              <q-icon name="add" size="28px" />
            </button>
          </div>

          <div class="an-group an-upload__fields">
            <button
              type="button"
              class="an-group__row"
              @click="albumSheet = true"
            >
              <span>Album</span>
              <span class="an-upload__value">
                {{ uploads.fields.albumName || 'None' }}
                <q-icon name="chevron_right" size="18px" />
              </span>
            </button>
            <div class="an-upload__people">
              <div class="an-group__row an-upload__people-head">
                <span>People</span>
                <span class="an-upload__value">
                  {{
                    uploads.fields.people.length
                      ? `${uploads.fields.people.length}`
                      : 'None'
                  }}
                  <q-icon name="chevron_right" size="18px" />
                </span>
              </div>
              <div class="an-upload__chips">
                <button
                  v-for="name in uploads.fields.people"
                  :key="name"
                  type="button"
                  class="an-upload__chip"
                  @click="removePerson(name)"
                >
                  {{ name }}
                  <q-icon name="close" size="14px" />
                </button>
                <form class="an-upload__chip-add" @submit.prevent="addPerson">
                  <input
                    v-model="personDraft"
                    type="text"
                    placeholder="Add a name"
                    enterkeyhint="done"
                  />
                </form>
              </div>
            </div>
            <label class="an-group__row">
              <span>Place</span>
              <span class="an-upload__value">
                <input
                  v-model="uploads.fields.place"
                  class="an-upload__inline"
                  type="text"
                  placeholder="None"
                />
                <q-icon name="chevron_right" size="18px" />
              </span>
            </label>
            <button
              type="button"
              class="an-group__row"
              @click="dateSheet = true"
            >
              <span>Date</span>
              <span class="an-upload__value">
                {{ dateLabel }}
                <q-icon name="chevron_right" size="18px" />
              </span>
            </button>
          </div>
        </template>
      </div>

      <footer class="an-upload__footer">
        <button
          v-if="!uploads.summaryOpen"
          type="button"
          class="an-upload__start"
          :disabled="!canStart"
          @click="uploads.start()"
        >
          {{ uploads.running ? 'Uploading…' : 'Start upload' }}
        </button>
        <button v-else type="button" class="an-upload__start" @click="finish">
          Done
        </button>
        <button
          v-if="uploads.summaryOpen"
          type="button"
          class="an-upload__more"
          @click="$emit('pick')"
        >
          Add more
        </button>
        <button
          v-if="hasRetry && uploads.summaryOpen"
          type="button"
          class="an-upload__more"
          @click="uploads.retryFailed()"
        >
          Retry failed
        </button>
      </footer>
    </section>

    <Teleport to="body">
      <div v-if="albumSheet" class="an-picker" @click.self="albumSheet = false">
        <section
          class="an-picker__panel"
          role="dialog"
          aria-label="Choose album"
        >
          <div class="an-picker__handle" />
          <header>
            <button type="button" @click="albumSheet = false">Cancel</button>
            <strong>Album</strong>
            <span />
          </header>
          <div class="an-group an-picker__list">
            <button
              type="button"
              class="an-group__row"
              @click="chooseAlbum(null)"
            >
              <span>None</span>
              <q-icon
                v-if="!uploads.fields.albumId"
                name="check"
                color="primary"
              />
            </button>
            <button
              v-for="item in albums"
              :key="item.id"
              type="button"
              class="an-group__row"
              @click="chooseAlbum(item)"
            >
              <span>{{ item.name }}</span>
              <q-icon
                v-if="String(uploads.fields.albumId) === String(item.id)"
                name="check"
                color="primary"
              />
            </button>
          </div>
          <p v-if="!albums.length" class="an-upload__empty-albums">
            Albums you can add to will appear here.
          </p>
        </section>
      </div>
    </Teleport>

    <DatePickerSheet
      :open="dateSheet"
      :photo="datePhoto"
      @close="dateSheet = false"
      @save="saveDate"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import DatePickerSheet from '@/components/DatePickerSheet.vue'
import { listAlbums } from '@/services/albums'
import { useUploadStore } from '@/stores/uploads'
import { datePayload, previewDateLabel } from '@/utils/photos'

defineEmits(['pick'])

const uploads = useUploadStore()
const router = useRouter()

const albumSheet = ref(false)
const dateSheet = ref(false)
const albums = ref([])
const personDraft = ref('')
const openReasonId = ref('')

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
    uploads.items.some(item =>
      ['selected', 'paused', 'failed', 'cancelled'].includes(item.phase)
    )
)

const hasRetry = computed(() =>
  uploads.items.some(item => item.phase === 'failed')
)

const navActionLabel = computed(() => (uploads.summaryOpen ? 'Done' : 'Upload'))

const navActionDisabled = computed(() => {
  if (uploads.summaryOpen) return false
  return !canStart.value
})

const dateLabel = computed(() => {
  const draft = uploads.fields.dateDraft
  if (!draft) return 'None'
  return previewDateLabel(draft)
})

const datePhoto = computed(() => {
  const draft = uploads.fields.dateDraft
  if (!draft) return { date_precision: 'unknown' }
  const year = Number(draft.year) || new Date().getFullYear()
  const month = String(draft.month || 1).padStart(2, '0')
  const day = String(draft.day || 1).padStart(2, '0')
  return {
    date_precision: draft.date_precision || draft.precision,
    date_approximate: Boolean(draft.approximate || draft.date_approximate),
    taken_start: `${year}-${month}-${day}`
  }
})

const resultTitle = computed(() => {
  const count = uploads.summary.created.length
  if (count === 1) return '1 photo added'
  if (count > 1) return `${count} photos added`
  if (uploads.summary.duplicate.length) return 'Already in the archive'
  return 'No photos added'
})

const countRows = computed(() => [
  { key: 'created', label: 'Added', count: uploads.summary.created.length },
  {
    key: 'duplicate',
    label: 'Duplicate',
    count: uploads.summary.duplicate.length
  },
  {
    key: 'rejected',
    label: 'Failed',
    count: uploads.summary.rejected.length
  }
])

watch(
  () => uploads.sheetOpen,
  async open => {
    if (!open) {
      albumSheet.value = false
      dateSheet.value = false
      openReasonId.value = ''
      return
    }
    try {
      albums.value = await listAlbums()
    } catch {
      albums.value = []
    }
  }
)

function badgeFor(item) {
  if (item.phase === 'selected' || item.phase === 'queued') return null
  if (item.phase === 'uploading') {
    return { tone: 'progress', text: '', label: `Uploading ${item.progress}%` }
  }
  if (item.phase === 'paused') {
    return {
      tone: 'progress',
      text: `${item.progress || 0}%`,
      label: item.message || 'Paused'
    }
  }
  if (item.phase === 'created') {
    return { tone: 'done', text: '', label: 'Added' }
  }
  if (item.phase === 'duplicate') {
    return { tone: 'dup', text: 'Duplicate', label: 'Duplicate' }
  }
  if (['failed', 'rejected', 'cancelled'].includes(item.phase)) {
    return { tone: 'fail', text: 'Failed', label: item.message || 'Failed' }
  }
  return null
}

function itemControls(item) {
  if (item.phase === 'uploading') {
    return [
      { id: 'pause', label: 'Pause', run: () => uploads.pauseItem(item) },
      { id: 'cancel', label: 'Cancel', run: () => uploads.cancelItem(item) }
    ]
  }
  if (item.phase === 'paused') {
    return [
      { id: 'resume', label: 'Resume', run: () => uploads.resumeItem(item) },
      { id: 'cancel', label: 'Cancel', run: () => uploads.cancelItem(item) }
    ]
  }
  if (item.phase === 'queued' && uploads.running) {
    return [
      { id: 'cancel', label: 'Cancel', run: () => uploads.cancelItem(item) }
    ]
  }
  return []
}

function onBadgeTap(item) {
  if (
    !['failed', 'rejected', 'cancelled', 'duplicate', 'paused'].includes(
      item.phase
    )
  ) {
    return
  }
  openReasonId.value = openReasonId.value === item.id ? '' : item.id
}

function chooseAlbum(album) {
  uploads.fields.albumId = album?.id || ''
  uploads.fields.albumName = album?.name || ''
  albumSheet.value = false
}

function addPerson() {
  const name = personDraft.value.trim()
  if (!name) return
  if (!uploads.fields.people.includes(name)) uploads.fields.people.push(name)
  personDraft.value = ''
}

function removePerson(name) {
  uploads.fields.people = uploads.fields.people.filter(item => item !== name)
}

function saveDate(draft) {
  uploads.fields.dateDraft = {
    ...draft,
    ...datePayload(draft)
  }
  dateSheet.value = false
}

function onCancel() {
  if (uploads.running) uploads.cancel()
  if (uploads.summary.created.length || uploads.summary.duplicate.length) {
    uploads.bumpLibrary()
  }
  // Dismiss clears the batch so Cancel does not leave a stale overlay.
  uploads.clearFinished()
}

function onNavAction() {
  if (uploads.summaryOpen) finish()
  else if (canStart.value) uploads.start()
}

function goLogin() {
  router.push({ name: 'login', query: { redirect: '/' } })
}

function finish() {
  if (uploads.summary.created.length || uploads.summary.duplicate.length) {
    uploads.bumpLibrary()
  }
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
  background: rgba(0, 0, 0, 0.4);
}

.an-upload__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 92vh;
  overflow: hidden;
  border-radius: 12px 12px 0 0;
  background: var(--an-grouped);
  color: var(--an-ink);
}

.an-upload__handle {
  width: 36px;
  height: 5px;
  margin: 8px auto 0;
  border-radius: 999px;
  background: var(--an-line);
}

.an-upload__nav {
  position: sticky;
  top: 0;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  min-height: 44px;
  padding: 4px 8px 8px;
  background: color-mix(in srgb, var(--an-grouped) 86%, transparent);
  backdrop-filter: blur(18px);
}

.an-upload__nav strong {
  font-size: 17px;
  font-weight: 600;
}

.an-upload__nav-btn {
  min-height: 44px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  color: var(--an-blue);
  font: inherit;
  font-size: 17px;
  justify-self: start;
}

.an-upload__nav-btn--primary {
  justify-self: end;
  font-weight: 600;
}

.an-upload__nav-btn:disabled {
  opacity: 0.35;
}

.an-upload__body {
  flex: 1;
  overflow: auto;
  padding: 0 16px 12px;
}

.an-upload__private {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 4px 4px 12px;
  color: var(--an-muted);
  font-size: 13px;
  line-height: 1.35;
}

.an-upload__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2px;
  margin: 0 -16px 16px;
}

.an-upload__tile,
.an-upload__add {
  position: relative;
  margin: 0;
  overflow: hidden;
  aspect-ratio: 1;
  background: var(--an-fill);
}

.an-upload__tile img,
.an-upload__fallback {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.an-upload__fallback {
  display: grid;
  place-items: center;
  padding: 8px;
  font-size: 0.72rem;
  text-align: center;
}

.an-upload__add {
  display: grid;
  place-items: center;
  border: 0;
  color: var(--an-blue);
}

.an-upload__badge {
  position: absolute;
  right: 6px;
  bottom: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  min-height: 22px;
  padding: 0 6px;
  border: 0;
  border-radius: 999px;
  color: #fff;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
}

.an-upload__badge--done {
  background: #34c759;
}

.an-upload__badge--dup {
  background: #ff9f0a;
}

.an-upload__badge--fail {
  background: var(--an-red);
}

.an-upload__badge--progress {
  width: 28px;
  height: 28px;
  padding: 0;
  background: rgba(0, 0, 0, 0.45);
}

.an-upload__ring {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: conic-gradient(
    #fff calc(var(--p) * 1%),
    rgba(255, 255, 255, 0.28) 0
  );
  mask: radial-gradient(farthest-side, transparent 58%, #000 60%);
}

.an-upload__reason {
  position: absolute;
  inset: auto 0 0;
  margin: 0;
  padding: 6px;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  font-size: 11px;
  line-height: 1.3;
}

.an-upload__controls {
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: 4px;
  z-index: 2;
  display: flex;
  gap: 4px;
}

.an-upload__controls button {
  flex: 1;
  min-height: 28px;
  border: 0;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.62);
  color: #fff;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
}

.an-upload__stats {
  margin: 0 0 10px;
  color: var(--an-muted);
  font-size: 0.85rem;
  font-weight: 600;
}

.an-upload__fields {
  margin: 0 0 12px;
}

.an-upload__value {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: var(--an-muted);
}

.an-upload__inline {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  text-align: right;
  outline: none;
}

.an-upload__inline::placeholder {
  color: var(--an-muted);
}

.an-upload__people {
  border-bottom: 0.5px solid var(--an-line);
}

.an-upload__people .an-group__row {
  border-bottom: 0;
}

.an-upload__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 16px 12px;
}

.an-upload__chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 0 8px 0 10px;
  border: 0;
  border-radius: 999px;
  background: var(--an-fill);
  color: inherit;
  font: inherit;
  font-size: 13px;
}

.an-upload__chip-add input {
  min-height: 28px;
  width: 110px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background: var(--an-fill);
  color: inherit;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.an-upload__reject,
.an-upload__auth {
  margin: 0 0 12px;
  color: var(--an-red);
  font-size: 13px;
}

.an-upload__text-btn,
.an-upload__more {
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--an-blue);
  font: inherit;
  font-size: 17px;
}

.an-upload__result {
  padding: 12px 0 8px;
  text-align: center;
}

.an-upload__check {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin: 8px auto 12px;
  border-radius: 50%;
  background: #34c759;
  color: #fff;
}

.an-upload__result h2 {
  margin: 0 0 16px;
  font-size: 22px;
  font-weight: 700;
}

.an-upload__counts {
  margin: 0 0 12px;
  text-align: left;
}

.an-upload__counts .is-zero {
  color: var(--an-muted);
}

.an-upload__notes {
  margin: 0 0 12px;
  padding: 0 4px;
  color: var(--an-muted);
  font-size: 13px;
  text-align: left;
}

.an-upload__footer {
  display: grid;
  gap: 4px;
  padding: 8px 16px calc(12px + var(--an-safe-bottom));
  background: color-mix(in srgb, var(--an-grouped) 92%, transparent);
}

.an-upload__start {
  width: 100%;
  min-height: 50px;
  border: 0;
  border-radius: 12px;
  background: var(--an-blue);
  color: #fff;
  font: inherit;
  font-size: 17px;
  font-weight: 600;
}

.an-upload__start:disabled {
  opacity: 0.4;
}

.an-picker {
  position: fixed;
  inset: 0;
  z-index: 7600;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
}

.an-picker__panel {
  width: 100%;
  max-height: 70vh;
  overflow: auto;
  border-radius: 12px 12px 0 0;
  background: var(--an-grouped);
}

.an-picker__handle {
  width: 36px;
  height: 5px;
  margin: 8px auto 0;
  border-radius: 999px;
  background: var(--an-line);
}

.an-picker header {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 8px 16px;
}

.an-picker header button {
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--an-blue);
  font: inherit;
}

.an-picker__list {
  margin-bottom: calc(16px + var(--an-safe-bottom));
}

.an-upload__empty-albums {
  margin: 0 16px 16px;
  color: var(--an-muted);
}

@media (min-width: 820px) {
  .an-upload {
    align-items: center;
    justify-content: center;
    padding: 24px;
  }

  .an-upload__panel {
    width: min(520px, 100%);
    max-height: min(86vh, 760px);
    border-radius: 12px;
  }

  .an-upload__handle {
    display: none;
  }

  .an-picker {
    align-items: center;
    padding: 24px;
  }

  .an-picker__panel {
    width: min(420px, 100%);
    border-radius: 12px;
  }

  .an-picker__handle {
    display: none;
  }
}
</style>
