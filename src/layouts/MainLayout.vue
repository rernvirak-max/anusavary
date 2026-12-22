<template>
  <q-layout view="lHh Lpr lFf" class="an-shell">
    <q-header
      v-if="!gallery.viewerOpen"
      class="an-topbar"
      :class="{ 'an-topbar--hidden': topHidden && isCompact }"
    >
      <div class="an-topbar__inner">
        <div>
          <p class="an-topbar__kicker">{{ auth.roleLabel }}</p>
          <h1 class="an-display an-topbar__title">{{ title }}</h1>
        </div>
        <div class="an-topbar__actions">
          <ThemeToggle />
          <q-btn flat round dense icon="more_horiz" aria-label="Account">
            <q-menu>
              <q-list style="min-width: 200px">
                <q-item>
                  <q-item-section>
                    <q-item-label>{{ auth.user?.name }}</q-item-label>
                    <q-item-label caption>{{ auth.user?.email }}</q-item-label>
                  </q-item-section>
                </q-item>
                <q-item clickable v-close-popup to="/trash">
                  <q-item-section>Trash</q-item-section>
                </q-item>
                <q-item
                  v-if="auth.isAdmin"
                  clickable
                  v-close-popup
                  to="/family"
                >
                  <q-item-section>Family</q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable v-close-popup @click="signOut">
                  <q-item-section>Sign out</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </div>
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
      color="primary"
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
          <q-icon :name="tab.icon" size="22px" />
          <span>{{ tab.label }}</span>
        </router-link>
      </nav>
    </q-footer>
  </q-layout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'
import { useGalleryStore } from '@/stores/gallery'

const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const gallery = useGalleryStore()

const isCompact = computed(() => $q.screen.lt.md)
const topHidden = ref(false)
let lastY = 0

const title = computed(() => {
  if (route.name === 'albums' || route.name === 'album-detail') return 'Albums'
  if (route.name === 'shared') return 'Shared'
  if (route.name === 'search') return 'Search'
  if (route.name === 'upload') return 'Upload'
  if (route.name === 'trash') return 'Trash'
  if (route.name === 'family') return 'Family'
  return 'Photos'
})

const tabItems = computed(() => [
  { to: '/timeline', label: 'Photos', icon: 'photo_library' },
  { to: '/albums', label: 'Albums', icon: 'photo_album' },
  { to: '/shared', label: 'Shared', icon: 'group' },
  { to: '/search', label: 'Search', icon: 'search' }
])

function onScroll() {
  const y = window.scrollY || 0
  topHidden.value = y > lastY && y > 24
  lastY = y
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})

async function signOut() {
  await auth.logout()
  await router.push({ name: 'login' })
}
</script>

<style scoped>
.an-topbar {
  padding-top: var(--an-safe-top);
  transition: transform 0.2s ease;
}

.an-topbar--hidden {
  transform: translateY(-110%);
}

.an-topbar__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 52px;
  padding: 0 12px 0 16px;
}

.an-topbar__kicker {
  margin: 0;
  color: var(--an-muted);
  font-size: 0.7rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.an-topbar__title {
  margin: 0;
  font-size: 1.35rem;
  line-height: 1.1;
}

.an-topbar__actions {
  display: flex;
  align-items: center;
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

.an-rail__item.router-link-active,
.an-tabbar__item.router-link-active {
  color: var(--an-terracotta);
}

.an-tabbar {
  padding-bottom: var(--an-safe-bottom);
}

.an-tabbar__nav {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-height: 56px;
}

.an-fab {
  position: fixed;
  right: 16px;
  bottom: calc(var(--an-tabbar) + 12px);
  z-index: 20;
  width: 56px;
  height: 56px;
}

@media (min-width: 1024px) {
  .an-fab {
    bottom: 24px;
  }
}
</style>
