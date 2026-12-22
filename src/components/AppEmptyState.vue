<template>
  <section class="an-empty">
    <div class="an-empty__art" aria-hidden="true">
      <svg viewBox="0 0 160 120" fill="none">
        <rect
          x="18"
          y="28"
          width="124"
          height="74"
          rx="16"
          stroke="currentColor"
          stroke-width="2.4"
        />
        <circle
          cx="52"
          cy="54"
          r="8"
          stroke="currentColor"
          stroke-width="2.4"
        />
        <path
          d="M30 90 L62 62 L84 80 L104 58 L130 90"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linejoin="round"
        />
        <path
          d="M118 22 h18 a8 8 0 0 1 8 8 v10"
          stroke="currentColor"
          stroke-width="2.4"
        />
      </svg>
    </div>
    <h2 class="an-display an-empty__title">{{ title }}</h2>
    <p class="an-muted an-empty__body">{{ body }}</p>
    <div v-if="$slots.actions" class="an-empty__actions">
      <slot name="actions" />
    </div>
  </section>
</template>

<script setup>
defineProps({
  icon: { type: String, default: 'photo_library' },
  title: { type: String, required: true },
  body: { type: String, required: true }
})
</script>

<style scoped>
.an-empty {
  padding: 36px 24px 48px;
  text-align: center;
}

.an-empty__art {
  width: 148px;
  margin: 0 auto 8px;
  color: var(--an-brass);
}

.an-empty__art svg {
  width: 100%;
  height: auto;
}

.an-empty__title {
  margin: 8px 0;
  font-size: 1.55rem;
}

.an-empty__body {
  margin: 0 auto;
  max-width: 28rem;
  line-height: 1.55;
}

.an-empty__actions {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
}
</style>
