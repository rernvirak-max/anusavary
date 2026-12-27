<template>
  <section class="an-empty">
    <div class="an-empty__art" aria-hidden="true">
      <span class="an-icon-circle">
        <q-icon :name="icon" size="22px" />
      </span>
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
  padding: 48px 24px;
  text-align: center;
  border-radius: var(--an-radius);
  background: var(--an-glass);
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
  margin: 12px 16px;
  animation: an-fade-up 0.4s ease both;
}

.an-empty__art {
  display: flex;
  justify-content: center;
  margin-bottom: 12px;
}

.an-empty__art .an-icon-circle {
  width: 56px;
  height: 56px;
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
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

@media (min-width: 900px) {
  .an-empty {
    margin: 12px 28px;
  }
}
</style>
