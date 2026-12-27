<template>
  <div class="an-date-strip">
    <button
      type="button"
      class="an-date-strip__month"
      :aria-label="`Change month, currently ${monthLabel}`"
      @click="$emit('month-click')"
    >
      <span>{{ monthLabel }}</span>
      <q-icon name="expand_more" size="18px" />
    </button>
    <div class="an-date-strip__days" role="listbox" :aria-label="ariaLabel">
      <button
        v-for="day in days"
        :key="day.key"
        type="button"
        role="option"
        class="an-date-strip__day"
        :class="{
          'is-selected': day.key === selectedKey,
          'has-photos': day.hasPhotos
        }"
        :aria-selected="day.key === selectedKey"
        @click="$emit('select', day)"
      >
        <span
          class="an-date-strip__dot"
          :class="{
            'is-active': day.key === selectedKey,
            'is-on': day.hasPhotos
          }"
          aria-hidden="true"
        />
        <strong>{{ day.date }}</strong>
        <small>{{ day.weekday }}</small>
      </button>
    </div>
  </div>
</template>

<script setup>
defineProps({
  monthLabel: { type: String, required: true },
  days: { type: Array, required: true },
  selectedKey: { type: String, default: '' },
  ariaLabel: { type: String, default: 'Days with photos' }
})

defineEmits(['select', 'month-click'])
</script>

<style scoped>
.an-date-strip {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
  align-items: center;
}

.an-date-strip__month {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 40px;
  padding: 0 4px 0 2px;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.an-date-strip__days {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding-bottom: 2px;
  scrollbar-width: none;
}

.an-date-strip__days::-webkit-scrollbar {
  display: none;
}

.an-date-strip__day {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 44px;
  padding: 6px 8px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  transition: background 0.2s ease;
}

.an-date-strip__day strong {
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1;
}

.an-date-strip__day small {
  color: var(--an-muted);
  font-size: 0.72rem;
  font-weight: 500;
  text-transform: uppercase;
}

.an-date-strip__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: transparent;
}

.an-date-strip__dot.is-on {
  background: #3a3a3c;
}

.an-date-strip__dot.is-active {
  background: #e5484d;
}

.an-date-strip__day.is-selected {
  background: rgba(17, 17, 17, 0.06);
}

body.body--dark .an-date-strip__day.is-selected {
  background: rgba(255, 255, 255, 0.08);
}

@media (max-width: 720px) {
  .an-date-strip {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}
</style>
