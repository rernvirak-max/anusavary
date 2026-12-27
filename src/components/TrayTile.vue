<template>
  <component
    :is="tag"
    class="an-tray-tile"
    :class="`an-tray-tile--${tone}`"
    :to="to"
    :type="tag === 'button' ? 'button' : undefined"
    @click="onClick"
  >
    <div class="an-tray-tile__top">
      <span class="an-tray-tile__icon" aria-hidden="true">
        <q-icon :name="icon" size="18px" />
      </span>
      <span class="an-tray-tile__meta">
        <small>{{ label }}</small>
        <strong>
          <slot name="value">{{ value }}</slot>
        </strong>
      </span>
    </div>
    <p v-if="hint" class="an-tray-tile__hint">{{ hint }}</p>
    <div v-if="$slots.footer || progress != null" class="an-tray-tile__foot">
      <slot name="footer">
        <div
          v-if="progress != null"
          class="an-tray-tile__bar"
          aria-hidden="true"
        >
          <span
            :style="{ width: `${Math.max(0, Math.min(100, progress))}%` }"
          />
        </div>
      </slot>
    </div>
    <div v-if="$slots.media" class="an-tray-tile__media" aria-hidden="true">
      <slot name="media" />
    </div>
  </component>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  icon: { type: String, default: 'photo' },
  label: { type: String, required: true },
  value: { type: [String, Number], default: '' },
  hint: { type: String, default: '' },
  tone: {
    type: String,
    default: 'teal',
    validator: v => ['teal', 'olive', 'copper', 'slate'].includes(v)
  },
  to: { type: [String, Object], default: null },
  progress: { type: Number, default: null }
})

const emit = defineEmits(['click'])

const tag = computed(() => (props.to ? 'router-link' : 'button'))

function onClick(event) {
  emit('click', event)
}
</script>

<style scoped>
.an-tray-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 132px;
  padding: 16px;
  border: 0;
  border-radius: 24px;
  color: #fff;
  text-align: left;
  text-decoration: none;
  overflow: hidden;
  backdrop-filter: blur(18px) saturate(1.3);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  cursor: pointer;
  transition: transform 0.2s ease;
}

.an-tray-tile:hover {
  transform: translateY(-2px);
}

.an-tray-tile--teal {
  background: linear-gradient(
    145deg,
    rgba(47, 143, 138, 0.55),
    rgba(20, 40, 42, 0.72)
  );
}

.an-tray-tile--olive {
  background: linear-gradient(
    145deg,
    rgba(90, 140, 70, 0.5),
    rgba(28, 36, 20, 0.75)
  );
}

.an-tray-tile--copper {
  background: linear-gradient(
    145deg,
    rgba(184, 107, 74, 0.55),
    rgba(42, 24, 18, 0.78)
  );
}

.an-tray-tile--slate {
  background: linear-gradient(
    145deg,
    rgba(90, 110, 140, 0.5),
    rgba(20, 24, 34, 0.78)
  );
}

.an-tray-tile__top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  position: relative;
  z-index: 1;
}

.an-tray-tile__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
}

.an-tray-tile__meta {
  display: grid;
  gap: 2px;
}

.an-tray-tile__meta small {
  font-size: 0.78rem;
  opacity: 0.78;
}

.an-tray-tile__meta strong {
  font-family: var(--an-font-display);
  font-size: 1.85rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
}

.an-tray-tile__hint {
  margin: 0;
  position: relative;
  z-index: 1;
  font-size: 0.86rem;
  line-height: 1.35;
  opacity: 0.78;
}

.an-tray-tile__foot {
  margin-top: auto;
  position: relative;
  z-index: 1;
}

.an-tray-tile__bar {
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  overflow: hidden;
}

.an-tray-tile__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: rgba(255, 255, 255, 0.88);
}

.an-tray-tile__media {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.an-tray-tile__media :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.28;
  filter: saturate(0.85);
}
</style>
