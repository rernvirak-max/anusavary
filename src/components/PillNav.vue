<template>
  <nav class="an-pill-nav" :aria-label="label">
    <div class="an-pill-nav__track">
      <router-link
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="an-pill-nav__item"
        :class="{ 'is-active': isActive(item) }"
      >
        {{ item.label }}
      </router-link>
    </div>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'

defineProps({
  items: { type: Array, required: true },
  label: { type: String, default: 'Primary' }
})

const route = useRoute()

function isActive(item) {
  if (typeof item.active === 'function') return item.active(route)
  if (item.match === 'exact') {
    return route.path === item.to || route.name === item.name
  }
  const path = typeof item.to === 'string' ? item.to : item.to?.path
  if (!path) return route.name === item.name
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<style scoped>
.an-pill-nav {
  display: flex;
  justify-content: center;
  width: 100%;
}

.an-pill-nav__track {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  max-width: 100%;
  padding: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.an-pill-nav__track::-webkit-scrollbar {
  display: none;
}

.an-pill-nav__item {
  flex: 0 0 auto;
  min-height: 40px;
  padding: 0 18px;
  border-radius: var(--an-radius-pill);
  background: var(--an-glass-strong);
  color: var(--an-ink);
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 40px;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.an-pill-nav__item:hover {
  transform: translateY(-1px);
}

.an-pill-nav__item.is-active {
  background: #111;
  color: #fff;
  box-shadow: 0 10px 24px rgba(17, 17, 17, 0.22);
}

body.body--dark .an-pill-nav__item.is-active {
  background: #f5f5f7;
  color: #111;
}

@media (max-width: 720px) {
  .an-pill-nav__item {
    min-height: 36px;
    padding: 0 14px;
    font-size: 0.86rem;
    line-height: 36px;
  }
}
</style>
