<template>
  <section class="an-empty an-surface">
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
  padding: var(--an-space-6) var(--an-space-5);
  text-align: center;
}

.an-empty__icon {
  color: var(--an-brass);
}

.an-empty__title {
  margin: var(--an-space-3) 0 var(--an-space-2);
  font-size: 1.4rem;
}

.an-empty__body {
  margin: 0 auto;
  max-width: 32rem;
  line-height: 1.55;
}

.an-empty__actions {
  display: flex;
  justify-content: center;
  gap: var(--an-space-2);
  margin-top: var(--an-space-4);
}
</style>
