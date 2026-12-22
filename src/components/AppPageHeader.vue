<template>
  <header class="an-page-header">
    <div>
      <p v-if="eyebrow" class="an-page-header__eyebrow">{{ eyebrow }}</p>
      <h1 class="an-display an-page-header__title">{{ title }}</h1>
      <p v-if="description" class="an-muted an-page-header__description">
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.actions" class="an-page-header__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' }
})
</script>

<style scoped>
.an-page-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--an-space-4);
  margin-bottom: var(--an-space-5);
}

.an-page-header__eyebrow {
  margin: 0 0 var(--an-space-1);
  color: var(--an-brass);
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.an-page-header__title {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  line-height: 1.15;
}

.an-page-header__description {
  margin: var(--an-space-2) 0 0;
  max-width: 40rem;
  line-height: 1.5;
}

.an-page-header__actions {
  display: flex;
  align-items: flex-start;
  gap: var(--an-space-2);
}
</style>
