<template>
  <section class="an-tray" :class="{ 'an-tray--raised': raised }">
    <button
      v-if="expandable"
      type="button"
      class="an-tray__handle"
      :aria-expanded="raised ? 'true' : 'false'"
      aria-label="Toggle quick actions"
      @click="$emit('toggle')"
    >
      <q-icon :name="raised ? 'expand_more' : 'expand_less'" />
    </button>
    <div class="an-tray__head" v-if="title || subtitle">
      <div>
        <h2 v-if="title">{{ title }}</h2>
        <p v-if="subtitle">{{ subtitle }}</p>
      </div>
      <slot name="head-actions" />
    </div>
    <div class="an-tray__tiles">
      <slot />
    </div>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  raised: { type: Boolean, default: false },
  expandable: { type: Boolean, default: true }
})

defineEmits(['toggle'])
</script>

<style scoped>
.an-tray {
  position: relative;
  padding: 18px 18px calc(18px + var(--an-safe-bottom));
  border-radius: 28px 28px 0 0;
  background: var(--an-tray);
  color: var(--an-tray-ink);
  box-shadow: 0 -20px 50px rgba(0, 0, 0, 0.18);
}

.an-tray__handle {
  display: grid;
  place-items: center;
  width: 100%;
  margin: -6px 0 10px;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
}

.an-tray__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.an-tray__head h2 {
  margin: 0;
  font-family: var(--an-font-display);
  font-size: 1.35rem;
  letter-spacing: -0.02em;
}

.an-tray__head p {
  margin: 4px 0 0;
  color: var(--an-tray-muted);
  font-size: 0.9rem;
}

.an-tray__tiles {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(200px, 1fr);
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}

.an-tray__tiles::-webkit-scrollbar {
  display: none;
}

@media (min-width: 900px) {
  .an-tray__tiles {
    grid-auto-flow: dense;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    overflow: visible;
  }
}
</style>
