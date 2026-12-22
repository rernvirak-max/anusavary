<template>
  <q-layout view="lHh Lpr lFf" class="an-shell">
    <q-header
      v-if="!gallery.viewerOpen"
      class="an-topbar"
      :class="{ 'an-topbar--compact': collapsed }"
    >
      <div class="an-topbar__row">
        <p class="an-display an-topbar__wordmark">Anusavary</p>
        <button
          type="button"
          class="an-avatar"
          aria-label="Open profile and settings"
          @click="profileOpen = true"
        >
          {{ initials }}
        </button>
      </div>
      <h1 class="an-display an-topbar__title">{{ title }}</h1>
    </q-header>

    <q-drawer
      v-if="!isCompact && !gallery.viewerOpen"
      show-if-above
      :width="92"
      class="an-rail"
      bordered
    >
      <div class="an-rail__brand an-display">A</div>
      <nav class="an-rail__nav" aria-label="Primary">
        <router-link
          v-for="item in tabItems"
          :key="item.to"
          :to="item.to"
          class="an-rail__item"
        >
          <q-icon :name="item.icon" size="22px" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-btn
      v-if="auth.canUpload && !gallery.selecting && !gallery.viewerOpen"
      class="an-fab"
      round
      unelevated
      icon="add"
      aria-label="Upload photos"
      to="/upload"
    />

    <q-footer
      v-if="isCompact && !gallery.viewerOpen && !gallery.selecting"
      class="an-tabbar"
    >
      <nav class="an-tabbar__nav" aria-label="Primary">
        <router-link
          v-for="tab in tabItems"
          :key="tab.to"
          :to="tab.to"
          class="an-tabbar__item"
        >
          <span class="an-tabbar__pill">
            <q-icon :name="tab.icon" size="22px" />
          </span>
          <span>{{ tab.label }}</span>
        </router-link>
      </nav>
    </q-footer>

    <ProfileSheet :open="profileOpen" @close="profileOpen = false" />
  </q-layout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute } from 'vue-router'
import ProfileSheet from '@/components/ProfileSheet.vue'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'

const $q = useQuasar()
const route = useRoute()
const auth = useAuthStore()
const gallery = useGalleryStore()

const isCompact = computed(() => $q.screen.lt.md)
const collapsed = ref(false)
const profileOpen = ref(false)

const title = computed(() => {
  if (route.name === 'albums' || route.name === 'album-detail') return 'Albums'
  if (route.name === 'shared') return 'Shared'
  if (route.name === 'search') return 'Search'
  if (route.name === 'upload') return 'Upload'
  if (route.name === 'trash') return 'Trash'
  if (route.name === 'family') return 'Family'
  return 'Photos'
})

const initials = computed(() => {
  const name = auth.user?.name || auth.user?.email || 'A'
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

const tabItems = computed(() => [
  { to: '/timeline', label: 'Photos', icon: 'photo_library' },
  { to: '/albums', label: 'Albums', icon: 'photo_album' },
  { to: '/shared', label: 'Shared', icon: 'group' },
  { to: '/search', label: 'Search', icon: 'search' }
])

function onScroll() {
  collapsed.value = (window.scrollY || 0) > 28
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.an-topbar {
  padding: var(--an-safe-top) 16px 8px;
  transition: padding 0.2s ease;
}

.an-topbar__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 36px;
}

.an-topbar__wordmark {
  margin: 0;
  font-size: 0.95rem;
  color: var(--an-brass);
}

.an-topbar__title {
  margin: 4px 0 0;
  font-size: 2.15rem;
  line-height: 1;
  transition:
    font-size 0.2s ease,
    margin 0.2s ease;
}

.an-topbar--compact .an-topbar__title {
  font-size: 1.15rem;
  margin-top: 0;
}

.an-avatar {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--an-terracotta), var(--an-brass));
  color: white;
  font-weight: 700;
}

.an-rail {
  background: var(--an-paper);
}

.an-rail__brand {
  display: grid;
  place-items: center;
  height: 64px;
  font-size: 1.4rem;
}

.an-rail__nav {
  display: grid;
  gap: 8px;
  padding: 8px;
}

.an-rail__item,
.an-tabbar__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 52px;
  color: var(--an-muted);
  font-size: 0.68rem;
  text-decoration: none;
}

.an-tabbar__item:active {
  transform: scale(0.94);
}

.an-tabbar__pill {
  display: grid;
  place-items: center;
  min-width: 52px;
  height: 30px;
  border-radius: 999px;
}

.an-rail__item.router-link-active,
.an-tabbar__item.router-link-active {
  color: var(--an-terracotta);
}

.an-tabbar__item.router-link-active .an-tabbar__pill {
  background: color-mix(in srgb, var(--an-terracotta) 16%, transparent);
}

.an-tabbar {
  padding-bottom: var(--an-safe-bottom);
}

.an-tabbar__nav {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-height: 64px;
}

.an-fab {
  position: fixed;
  right: 16px;
  bottom: calc(var(--an-tabbar) + 12px);
  z-index: 20;
  width: 58px;
  height: 58px;
  color: white;
  background: linear-gradient(145deg, #c46a4a, #8c4a32) !important;
  box-shadow: 0 12px 24px rgba(140, 74, 50, 0.35);
}

@media (min-width: 1024px) {
  .an-fab {
    bottom: 24px;
  }
}
</style>
