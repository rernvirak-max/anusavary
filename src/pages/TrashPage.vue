<template>
  <q-page class="an-gallery-page an-page an-trash">
    <div class="an-trash__head">
      <h1 class="an-display">Trash</h1>
      <button
        v-if="items.length"
        type="button"
        class="an-trash__empty"
        @click="confirmEmpty = true"
      >
        Empty trash
      </button>
    </div>
    <p class="an-muted">
      Deleted photos stay here until the days left run out. Restore them, or
      delete them permanently.
    </p>

    <div v-if="loading" class="an-skeleton an-trash__skeleton" />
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
      body="Photos you delete will appear here with the days left to restore them."
    />
    <ul v-else class="an-trash__list">
      <li v-for="item in items" :key="item.uuid || item.id">
        <img
          v-if="photoThumb(item)"
          :src="photoThumb(item)"
          :alt="item.original_name || 'Photo'"
        />
        <span v-else class="an-trash__fallback">No preview</span>
        <div>
          <strong>{{ item.caption || item.original_name || 'Photo' }}</strong>
          <small>{{ daysLabel(item) }}</small>
          <small v-if="item.removed_by_admin">Removed by Admin</small>
        </div>
        <div class="an-trash__actions">
          <button type="button" @click="restore(item)">Restore</button>
          <button type="button" @click="pendingDelete = item">
            Delete permanently
          </button>
        </div>
      </li>
    </ul>

    <div
      v-if="pendingDelete || confirmEmpty"
      class="an-confirm"
      @click.self="closeConfirm"
    >
      <section class="an-confirm__panel" role="dialog">
        <h2>{{ confirmEmpty ? 'Empty trash?' : 'Delete permanently?' }}</h2>
        <p>
          {{
            confirmEmpty
              ? 'Every photo in Trash will be removed and cannot be restored.'
              : 'This photo will be removed and cannot be restored.'
          }}
        </p>
        <div class="an-confirm__actions">
          <button type="button" @click="closeConfirm">Cancel</button>
          <button type="button" class="is-danger" @click="confirmDestroy">
            Delete
          </button>
        </div>
      </section>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import AppEmptyState from '@/components/AppEmptyState.vue'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import {
  deletePhotoForever,
  emptyTrash,
  listTrash,
  restorePhoto
} from '@/services/trash'
import { photoThumb } from '@/utils/photos'

const $q = useQuasar()
const items = ref([])
const loading = ref(true)
const error = ref('')
const pendingDelete = ref(null)
const confirmEmpty = ref(false)

function daysLabel(item) {
  const days = Number(item.days_left)
  if (days <= 0) return 'Deletes today'
  return days === 1 ? '1 day left' : `${days} days left`
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    items.value = await listTrash()
  } catch (err) {
    items.value = []
    error.value = apiErrorMessage(err, 'Trash could not be loaded.')
  } finally {
    loading.value = false
  }
}

async function restore(item) {
  try {
    await ensureCsrf()
    await restorePhoto(item)
    items.value = items.value.filter(
      row => String(row.uuid || row.id) !== String(item.uuid || item.id)
    )
  } catch (err) {
    $q.notify({
      message: apiErrorMessage(err, 'The photo could not be restored.'),
      color: 'dark'
    })
  }
}

function closeConfirm() {
  pendingDelete.value = null
  confirmEmpty.value = false
}

async function confirmDestroy() {
  try {
    await ensureCsrf()
    if (confirmEmpty.value) {
      await emptyTrash(items.value)
      items.value = []
    } else if (pendingDelete.value) {
      await deletePhotoForever(pendingDelete.value)
      const id = String(pendingDelete.value.uuid || pendingDelete.value.id)
      items.value = items.value.filter(row => String(row.uuid || row.id) !== id)
    }
  } catch (err) {
    $q.notify({
      message: apiErrorMessage(err, 'The photo could not be deleted.'),
      color: 'dark'
    })
  } finally {
    closeConfirm()
  }
}

onMounted(load)
</script>

<style scoped>
.an-trash__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.an-trash h1 {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.4rem);
}

.an-trash__empty,
.an-trash__actions button,
.an-confirm__actions button {
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
}

.an-trash__list {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
}

.an-trash__list li {
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 12px;
  margin-bottom: 10px;
  padding: 12px;
  border-radius: 20px;
  background: var(--an-glass-strong);
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
}

.an-trash__list img,
.an-trash__fallback {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 12px;
  background: var(--an-line);
}

.an-trash__fallback {
  display: grid;
  place-items: center;
  color: var(--an-muted);
  font-size: 0.75rem;
}

.an-trash__list small {
  display: block;
  color: var(--an-muted);
}

.an-trash__actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 8px;
}

.an-trash__skeleton {
  height: 180px;
  margin-top: 16px;
}

.an-confirm {
  position: fixed;
  inset: 0;
  z-index: 7800;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(20, 16, 12, 0.58);
}

.an-confirm__panel {
  width: 100%;
  padding: 20px 16px calc(16px + var(--an-safe-bottom));
  border-radius: 28px 28px 0 0;
  background: var(--an-glass-strong);
  backdrop-filter: var(--an-blur);
}

.an-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.an-confirm__actions .is-danger {
  border-radius: 12px;
  background: var(--an-terracotta);
  color: white;
}

@media (min-width: 820px) {
  .an-trash__list li {
    grid-template-columns: 64px 1fr auto;
    align-items: center;
  }

  .an-trash__actions {
    grid-column: auto;
  }

  .an-confirm {
    align-items: center;
  }

  .an-confirm__panel {
    width: min(420px, calc(100% - 48px));
    border-radius: 24px;
  }
}
</style>
