<template>
  <component
    :is="tag"
    class="an-glass-card"
    :class="[
      `an-glass-card--${tone}`,
      { 'an-glass-card--clickable': clickable || to || href }
    ]"
    :to="to"
    :href="href"
    v-bind="$attrs"
  >
    <div class="an-glass-card__top">
      <span class="an-icon-circle" aria-hidden="true">
        <q-icon :name="icon" size="18px" />
      </span>
      <button
        v-if="action"
        type="button"
        class="an-arrow-btn"
        :aria-label="actionLabel"
        @click.stop="$emit('action')"
      >
        <q-icon name="north_east" size="16px" />
      </button>
      <router-link
        v-else-if="to"
        :to="to"
        class="an-arrow-btn"
        :aria-label="actionLabel"
        @click.stop
      >
        <q-icon name="north_east" size="16px" />
      </router-link>
      <a
        v-else-if="href"
        :href="href"
        class="an-arrow-btn"
        :aria-label="actionLabel"
        @click.stop
      >
        <q-icon name="north_east" size="16px" />
      </a>
      <span v-else class="an-arrow-btn" aria-hidden="true">
        <q-icon name="north_east" size="16px" />
      </span>
    </div>
    <div class="an-glass-card__body">
      <p v-if="label" class="an-glass-card__label">{{ label }}</p>
      <div class="an-glass-card__value">
        <slot name="value">
          <strong>{{ value }}</strong>
          <small v-if="unit">{{ unit }}</small>
        </slot>
      </div>
      <p v-if="hint" class="an-glass-card__hint">{{ hint }}</p>
      <slot />
    </div>
    <div v-if="$slots.media" class="an-glass-card__media">
      <slot name="media" />
    </div>
  </component>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  icon: { type: String, default: 'photo' },
  label: { type: String, default: '' },
  value: { type: [String, Number], default: '' },
  unit: { type: String, default: '' },
  hint: { type: String, default: '' },
  tone: {
    type: String,
    default: 'frost',
    validator: v => ['frost', 'aurora', 'photo', 'dark'].includes(v)
  },
  to: { type: [String, Object], default: null },
  href: { type: String, default: '' },
  action: { type: Boolean, default: false },
  actionLabel: { type: String, default: 'Open' },
  clickable: { type: Boolean, default: false }
})

defineEmits(['action'])

const tag = computed(() => {
  if (props.to) return 'router-link'
  if (props.href) return 'a'
  return 'article'
})
</script>

<style scoped>
.an-glass-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 168px;
  padding: 16px;
  border-radius: var(--an-radius);
  background: var(--an-glass-strong);
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
  color: inherit;
  text-decoration: none;
  overflow: hidden;
  animation: an-fade-up 0.45s ease both;
}

.an-glass-card--aurora {
  background:
    linear-gradient(
      135deg,
      rgba(140, 190, 255, 0.45),
      rgba(255, 180, 140, 0.35),
      rgba(190, 150, 255, 0.35)
    ),
    rgba(255, 255, 255, 0.35);
}

.an-glass-card--photo {
  background: rgba(255, 255, 255, 0.28);
}

.an-glass-card--dark {
  background: rgba(255, 255, 255, 0.08);
  color: var(--an-tray-ink);
}

.an-glass-card--clickable {
  cursor: pointer;
  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease;
}

.an-glass-card--clickable:hover {
  transform: translateY(-2px);
  box-shadow: var(--an-shadow);
}

.an-glass-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.an-glass-card__label {
  margin: 0 0 4px;
  color: var(--an-muted);
  font-size: 0.82rem;
  font-weight: 500;
}

.an-glass-card__value {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 0;
}

.an-glass-card__value strong {
  font-family: var(--an-font-display);
  font-size: clamp(2.4rem, 4vw, 3.2rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.04em;
}

.an-glass-card__value small {
  color: var(--an-muted);
  font-size: 1rem;
  font-weight: 500;
}

.an-glass-card__hint {
  margin: 8px 0 0;
  color: var(--an-muted);
  font-size: 0.88rem;
  line-height: 1.35;
}

.an-glass-card__media {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.an-glass-card__media :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.35;
  filter: grayscale(0.2);
}

.an-glass-card__top,
.an-glass-card__body {
  position: relative;
  z-index: 1;
}

.an-glass-card__body {
  margin-top: auto;
}
</style>
