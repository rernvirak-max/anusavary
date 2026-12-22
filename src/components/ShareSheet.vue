<template>
  <Teleport to="body">
    <div v-if="open" class="an-share" @click.self="$emit('close')">
      <section
        class="an-share__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Share"
      >
        <div class="an-share__handle" aria-hidden="true" />
        <header class="an-share__head">
          <h2>Share</h2>
          <p>{{ summary }}</p>
        </header>

        <div
          class="an-share__choices"
          role="radiogroup"
          aria-label="Who can see"
        >
          <button
            v-for="choice in choices"
            :key="choice.value"
            type="button"
            role="radio"
            :aria-checked="visibility === choice.value"
            :class="{ 'is-on': visibility === choice.value }"
            @click="visibility = choice.value"
          >
            <q-icon :name="choice.icon" size="22px" />
            <span>
              <strong>{{ choice.label }}</strong>
              <small>{{ choice.hint }}</small>
            </span>
          </button>
        </div>

        <div v-if="visibility === 'family' && album" class="an-share__people">
          <p class="an-muted">Family permission</p>
          <button
            type="button"
            class="an-share__person"
            :class="{ 'is-on': familyPermission === 'view' }"
            @click="familyPermission = 'view'"
          >
            View only
          </button>
          <button
            type="button"
            class="an-share__person"
            :class="{ 'is-on': familyPermission === 'contribute' }"
            @click="familyPermission = 'contribute'"
          >
            Can add photos
          </button>
        </div>

        <div v-if="visibility === 'shared'" class="an-share__people">
          <input
            v-model="query"
            class="an-share__search"
            type="search"
            placeholder="Search family members"
            @input="searchPeople"
          />
          <p v-if="peopleError" class="an-share__error">{{ peopleError }}</p>
          <p v-else-if="!people.length" class="an-muted">
            Family members you can share with will appear here.
          </p>
          <label
            v-for="person in people"
            :key="person.id"
            class="an-share__person"
          >
            <input v-model="selectedIds" type="checkbox" :value="person.id" />
            <span>
              <strong>{{ person.name }}</strong>
              <small>{{ person.role }}</small>
            </span>
          </label>
        </div>

        <p v-if="saveError" class="an-share__error">{{ saveError }}</p>

        <footer class="an-share__footer">
          <button
            type="button"
            class="an-share__cancel"
            @click="$emit('close')"
          >
            Cancel
          </button>
          <button
            type="button"
            class="an-share__save"
            :disabled="saving"
            @click="save"
          >
            Save
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import {
  listShareablePeople,
  updateAlbumSharing,
  updatePhotoSharing,
  visibilitySummary
} from '@/services/sharing'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  open: { type: Boolean, default: false },
  photos: { type: Array, default: () => [] },
  album: { type: Object, default: null }
})

const emit = defineEmits(['close', 'saved'])

const auth = useAuthStore()
const visibility = ref('private')
const familyPermission = ref('view')
const query = ref('')
const selectedIds = ref([])
const people = ref([])
const peopleError = ref('')
const saveError = ref('')
const saving = ref(false)

const choices = [
  {
    value: 'private',
    label: 'Private',
    hint: 'Only you and the Admin',
    icon: 'lock'
  },
  {
    value: 'shared',
    label: 'Shared with specific people',
    hint: 'Choose who can see this',
    icon: 'group'
  },
  {
    value: 'family',
    label: 'Family',
    hint: 'Everyone in the archive',
    icon: 'home'
  }
]

const selectedPeople = computed(() =>
  people.value.filter(person => selectedIds.value.includes(person.id))
)

const summary = computed(() =>
  visibilitySummary(visibility.value, selectedPeople.value)
)

watch(
  () => props.open,
  async open => {
    if (!open) return
    const source = props.album || props.photos[0] || {}
    visibility.value = source.visibility || 'private'
    familyPermission.value = source.family_permission || 'view'
    query.value = ''
    selectedIds.value = Array.isArray(source.shared_user_ids)
      ? [...source.shared_user_ids]
      : Array.isArray(source.members)
        ? source.members.map(member => member.id)
        : []
    saveError.value = ''
    peopleError.value = ''
    await searchPeople()
  }
)

async function searchPeople() {
  peopleError.value = ''
  try {
    const rows = await listShareablePeople(query.value)
    people.value = rows.filter(
      person => String(person.id) !== String(auth.user?.id)
    )
  } catch (error) {
    people.value = []
    peopleError.value = apiErrorMessage(
      error,
      'Family members could not be loaded.'
    )
  }
}

async function save() {
  saving.value = true
  saveError.value = ''
  try {
    await ensureCsrf()
    const payload = {
      visibility: visibility.value,
      userIds: selectedIds.value,
      familyPermission: familyPermission.value
    }
    if (props.album?.id) {
      const album = await updateAlbumSharing(props.album.id, payload)
      emit('saved', { album })
    } else {
      const saved = []
      for (const photo of props.photos) {
        saved.push(await updatePhotoSharing(photo, payload))
      }
      emit('saved', { photos: saved })
    }
    emit('close')
  } catch (error) {
    saveError.value = apiErrorMessage(error, 'Sharing could not be saved.')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.an-share {
  position: fixed;
  inset: 0;
  z-index: 7700;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(20, 16, 12, 0.58);
}

.an-share__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: min(88vh, 760px);
  overflow: hidden;
  border-radius: 24px 24px 0 0;
  background: var(--an-surface);
  color: var(--an-ink);
}

.an-share__handle {
  width: 42px;
  height: 5px;
  margin: 10px auto 0;
  border-radius: 999px;
  background: var(--an-line);
}

.an-share__head {
  padding: 12px 16px 8px;
}

.an-share__head h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.an-share__head p,
.an-share__people p {
  margin: 4px 0 0;
  color: var(--an-muted);
}

.an-share__choices,
.an-share__people {
  overflow: auto;
  padding: 8px 16px;
}

.an-share__choices button,
.an-share__person {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  margin-top: 8px;
  padding: 8px 12px;
  border: 1px solid var(--an-line);
  border-radius: 16px;
  background: var(--an-paper);
  color: inherit;
  font: inherit;
  text-align: left;
}

.an-share__choices button.is-on {
  border-color: var(--an-terracotta);
  background: color-mix(in srgb, var(--an-terracotta) 12%, var(--an-paper));
}

.an-share__choices small,
.an-share__person small {
  display: block;
  color: var(--an-muted);
}

.an-share__search {
  width: 100%;
  min-height: 44px;
  margin-top: 8px;
  padding: 0 12px;
  border: 1px solid var(--an-line);
  border-radius: 12px;
  background: var(--an-paper);
  color: inherit;
  font: inherit;
}

.an-share__error {
  margin: 8px 16px 0;
  color: var(--an-terracotta);
}

.an-share__footer {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  padding: 12px 16px calc(12px + var(--an-safe-bottom));
  border-top: 1px solid var(--an-line);
}

.an-share__cancel,
.an-share__save {
  min-height: 44px;
  border: 0;
  font: inherit;
  font-weight: 600;
}

.an-share__cancel {
  background: transparent;
  color: var(--an-ink);
}

.an-share__save {
  border-radius: 12px;
  background: var(--an-terracotta);
  color: white;
}

@media (min-width: 820px) {
  .an-share {
    align-items: center;
    padding: 24px;
  }

  .an-share__panel {
    width: min(440px, 100%);
    border-radius: 24px;
  }

  .an-share__handle {
    display: none;
  }
}
</style>
