<template>
  <div v-if="open" class="an-date" @click.self="$emit('close')">
    <section class="an-date__panel" role="dialog" aria-label="Set date">
      <div class="an-date__handle" />
      <h2 class="an-display">Set date</h2>
      <p class="an-date__preview">{{ preview }}</p>

      <div
        class="an-date__precisions"
        role="tablist"
        aria-label="Date precision"
      >
        <button
          v-for="option in precisions"
          :key="option.value"
          type="button"
          :class="{ 'is-on': draft.precision === option.value }"
          @click="draft.precision = option.value"
        >
          {{ option.label }}
        </button>
      </div>

      <label v-if="draft.precision === 'day'" class="an-date__field">
        Exact day
        <input v-model="exactDay" type="date" />
      </label>

      <div v-if="draft.precision === 'month'" class="an-date__field">
        Month
        <div class="an-date__chips">
          <button
            v-for="(name, index) in months"
            :key="name"
            type="button"
            :class="{ 'is-on': draft.month === index + 1 }"
            @click="draft.month = index + 1"
          >
            {{ name.slice(0, 3) }}
          </button>
        </div>
      </div>

      <label v-if="draft.precision === 'year'" class="an-date__around">
        <input v-model="draft.approximate" type="checkbox" />
        Around
      </label>

      <div
        v-if="draft.precision !== 'unknown' && draft.precision !== 'decade'"
        class="an-date__years"
      >
        <button
          v-for="year in years"
          :key="year"
          type="button"
          :class="{ 'is-on': draft.year === year }"
          @click="draft.year = year"
        >
          {{ year }}
        </button>
      </div>

      <div v-if="draft.precision === 'decade'" class="an-date__chips">
        <button
          v-for="decade in decades"
          :key="decade"
          type="button"
          :class="{ 'is-on': draft.year === decade }"
          @click="draft.year = decade"
        >
          {{ decade }}s
        </button>
      </div>

      <div class="an-date__actions">
        <q-btn flat no-caps label="Cancel" @click="$emit('close')" />
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Save date"
          @click="$emit('save', { ...draft })"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { previewDateLabel } from '@/utils/photos'

const props = defineProps({
  open: { type: Boolean, default: false },
  photo: { type: Object, default: null }
})

defineEmits(['close', 'save'])

const precisions = [
  { label: 'Exact day', value: 'day' },
  { label: 'Month', value: 'month' },
  { label: 'Year', value: 'year' },
  { label: 'Decade', value: 'decade' },
  { label: 'Unknown', value: 'unknown' }
]
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]
const nowYear = new Date().getFullYear()
const years = Array.from(
  { length: nowYear + 1 - 1850 + 1 },
  (_, index) => nowYear + 1 - index
)
const decades = [2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950]

const draft = reactive({
  precision: 'year',
  year: nowYear,
  month: 1,
  day: 1,
  approximate: false
})

const exactDay = computed({
  get() {
    return `${draft.year}-${String(draft.month).padStart(2, '0')}-${String(draft.day).padStart(2, '0')}`
  },
  set(value) {
    const [year, month, day] = String(value).split('-').map(Number)
    if (year) draft.year = year
    if (month) draft.month = month
    if (day) draft.day = day
  }
})

const preview = computed(() => previewDateLabel(draft))

watch(
  () => [props.open, props.photo],
  () => {
    if (!props.open) return
    const photo = props.photo || {}
    const raw = photo.taken_start || ''
    const date = raw ? new Date(raw) : null
    const circa =
      photo.date_precision === 'circa' || Boolean(photo.date_approximate)
    draft.precision = circa
      ? 'year'
      : ['day', 'month', 'year', 'decade', 'unknown'].includes(
            photo.date_precision
          )
        ? photo.date_precision
        : 'year'
    draft.approximate = circa
    if (date && !Number.isNaN(date.getTime())) {
      draft.year = circa ? date.getFullYear() + 1 : date.getFullYear()
      draft.month = date.getMonth() + 1
      draft.day = date.getDate()
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.an-date {
  position: fixed;
  inset: 0;
  z-index: 7600;
  display: flex;
  align-items: flex-end;
  background: rgba(20, 16, 12, 0.42);
}

.an-date__panel {
  width: 100%;
  max-height: 88vh;
  overflow: auto;
  padding: 10px 16px calc(18px + var(--an-safe-bottom));
  border-radius: 24px 24px 0 0;
  background: var(--an-surface);
  color: var(--an-ink);
}

.an-date__handle {
  width: 42px;
  height: 5px;
  margin: 4px auto 12px;
  border-radius: 999px;
  background: var(--an-line);
}

.an-date h2 {
  margin: 0;
}

.an-date__preview {
  margin: 8px 0 12px;
  color: var(--an-ink);
  font-family: var(--an-font-display);
  font-size: 1.4rem;
}

.an-date__precisions,
.an-date__chips,
.an-date__years {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.an-date__years {
  max-height: 180px;
  overflow: auto;
  margin-top: 12px;
}

.an-date button {
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-line) 70%, transparent);
  color: inherit;
  font: inherit;
}

.an-date button.is-on {
  background: var(--an-terracotta);
  color: white;
}

.an-date__field,
.an-date__around {
  display: grid;
  gap: 6px;
  margin-top: 12px;
}

.an-date__field input {
  min-height: 42px;
  border: 1px solid var(--an-line);
  border-radius: 12px;
  background: var(--an-paper);
  color: inherit;
  font: inherit;
}

.an-date__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

@media (min-width: 820px) {
  .an-date {
    align-items: center;
    justify-content: center;
  }

  .an-date__panel {
    width: min(520px, calc(100% - 48px));
    border-radius: 24px;
  }
}
</style>
