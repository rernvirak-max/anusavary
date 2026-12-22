<template>
  <section class="an-empty">
    <q-icon :name="icon" size="36px" class="an-empty__icon" />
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
}

.an-empty__icon {
  color: var(--an-brass);
}

.an-empty__title {
  margin: 12px 0 8px;
  font-size: 1.35rem;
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
  margin-top: 16px;
}
</style>
