<template>
  <Teleport to="body">
    <div v-if="open" class="an-date" @click.self="$emit('close')">
      <section
        class="an-date__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Set date"
      >
        <div class="an-date__handle" aria-hidden="true" />
        <header class="an-date__head">
          <h2>Set date</h2>
          <p class="an-date__preview">{{ preview }}</p>
        </header>

        <div class="an-date__body">
          <div
            class="an-date__precisions"
            role="tablist"
            aria-label="Date precision"
          >
            <button
              v-for="option in precisions"
              :key="option.value"
              type="button"
              role="tab"
              :aria-selected="draft.precision === option.value"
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
            <div class="an-date__months">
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

          <label v-if="draft.precision === 'year'" class="an-date__switch">
            <span>Around</span>
            <input v-model="draft.approximate" type="checkbox" role="switch" />
            <span class="an-date__switch-ui" aria-hidden="true" />
          </label>

          <div
            v-if="draft.precision === 'year' || draft.precision === 'month'"
            ref="yearList"
            class="an-date__years"
            role="listbox"
            aria-label="Year"
          >
            <button
              v-for="year in years"
              :key="year"
              type="button"
              role="option"
              :aria-selected="draft.year === year"
              :class="{ 'is-on': draft.year === year }"
              @click="draft.year = year"
            >
              {{ year }}
            </button>
          </div>

          <div
            v-if="draft.precision === 'decade'"
            class="an-date__decades"
            role="listbox"
            aria-label="Decade"
          >
            <button
              v-for="decade in decades"
              :key="decade"
              type="button"
              role="option"
              :aria-selected="draft.year === decade"
              :class="{ 'is-on': draft.year === decade }"
              @click="draft.year = decade"
            >
              {{ decade }}s
            </button>
          </div>

          <p v-if="draft.precision === 'unknown'" class="an-date__unknown">
            This photo will sit in Unknown date at the end of the timeline.
          </p>
        </div>

        <footer class="an-date__footer">
          <button type="button" class="an-date__cancel" @click="$emit('close')">
            Cancel
          </button>
          <button
            type="button"
            class="an-date__save"
            @click="$emit('save', { ...draft })"
          >
            Save
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { previewDateLabel } from '@/utils/photos'

const props = defineProps({
  open: { type: Boolean, default: false },
  photo: { type: Object, default: null }
})

defineEmits(['close', 'save'])

const precisions = [
  { label: 'Day', value: 'day' },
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
const yearList = ref(null)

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

function scrollSelectedYear() {
  const list = yearList.value
  const selected = list?.querySelector('.is-on')
  selected?.scrollIntoView({ block: 'center' })
}

watch(
  () => [props.open, props.photo],
  async () => {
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
    } else if (!photo.taken_start) {
      draft.year = nowYear
      draft.month = 1
      draft.day = 1
    }
    await nextTick()
    scrollSelectedYear()
  },
  { immediate: true }
)

watch(
  () => draft.precision,
  async () => {
    await nextTick()
    scrollSelectedYear()
  }
)
</script>

<style scoped>
.an-date {
  position: fixed;
  inset: 0;
  z-index: 7600;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(20, 16, 12, 0.58);
}

.an-date__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: min(88vh, 760px);
  overflow: hidden;
  border-radius: 24px 24px 0 0;
  background: var(--an-surface);
  color: var(--an-ink);
  box-shadow: 0 -12px 40px rgba(20, 16, 12, 0.18);
}

.an-date__handle {
  flex: none;
  width: 42px;
  height: 5px;
  margin: 10px auto 0;
  border-radius: 999px;
  background: var(--an-line);
}

.an-date__head {
  flex: none;
  padding: 12px 16px 8px;
}

.an-date__head h2 {
  margin: 0;
  font-family: var(--an-font-body);
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
}

.an-date__preview {
  margin: 4px 0 0;
  color: var(--an-ink);
  font-family: var(--an-font-display);
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1.3;
}

.an-date__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 8px 16px 16px;
}

.an-date__precisions {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--an-line) 55%, transparent);
}

.an-date__precisions button,
.an-date__months button,
.an-date__years button,
.an-date__decades button {
  min-height: 44px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}

.an-date__precisions button {
  min-width: 0;
  padding: 0 2px;
  border-radius: 10px;
  font-size: 0.82rem;
  font-weight: 600;
}

.an-date__precisions button.is-on,
.an-date__months button.is-on,
.an-date__years button.is-on,
.an-date__decades button.is-on {
  background: var(--an-terracotta);
  color: white;
}

.an-date__field {
  display: grid;
  gap: 8px;
  margin-top: 16px;
  color: var(--an-muted);
  font-size: 0.92rem;
}

.an-date__field input {
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--an-line);
  border-radius: 12px;
  background: var(--an-paper);
  color: var(--an-ink);
  font: inherit;
}

.an-date__months {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.an-date__months button,
.an-date__decades button {
  border-radius: 12px;
  background: color-mix(in srgb, var(--an-line) 70%, transparent);
  font-weight: 600;
}

.an-date__switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  margin-top: 12px;
  padding: 0 4px;
  font-weight: 600;
}

.an-date__switch input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.an-date__switch-ui {
  position: relative;
  width: 48px;
  height: 28px;
  border-radius: 999px;
  background: var(--an-line);
}

.an-date__switch-ui::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: white;
  transition: transform 0.16s ease;
}

.an-date__switch input:checked + .an-date__switch-ui {
  background: var(--an-terracotta);
}

.an-date__switch input:checked + .an-date__switch-ui::after {
  transform: translateX(20px);
}

.an-date__years {
  display: flex;
  flex-direction: column;
  max-height: 220px;
  margin-top: 8px;
  overflow: auto;
  scroll-snap-type: y mandatory;
  border: 1px solid var(--an-line);
  border-radius: 14px;
  background: var(--an-paper);
}

.an-date__years button {
  flex: none;
  scroll-snap-align: center;
  border-radius: 0;
  font-size: 1.05rem;
}

.an-date__decades {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 16px;
}

.an-date__unknown {
  margin: 16px 0 0;
  color: var(--an-muted);
}

.an-date__footer {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  align-items: center;
  flex: none;
  padding: 12px 16px calc(12px + var(--an-safe-bottom));
  border-top: 1px solid var(--an-line);
  background: var(--an-surface);
}

.an-date__cancel,
.an-date__save {
  min-height: 44px;
  border: 0;
  font: inherit;
  font-weight: 600;
}

.an-date__cancel {
  padding: 0 8px;
  background: transparent;
  color: var(--an-ink);
}

.an-date__save {
  border-radius: 12px;
  background: var(--an-terracotta);
  color: white;
}

@media (min-width: 820px) {
  .an-date {
    align-items: center;
    padding: 24px;
  }

  .an-date__panel {
    width: min(440px, 100%);
    max-height: min(80vh, 680px);
    border-radius: 24px;
    box-shadow: var(--an-shadow);
  }

  .an-date__handle {
    display: none;
  }

  .an-date__head {
    padding-top: 20px;
  }

  .an-date__footer {
    padding-bottom: 16px;
  }
}
</style>
