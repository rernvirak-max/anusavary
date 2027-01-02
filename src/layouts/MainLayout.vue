<template>
  <q-layout view="hHh lpR fFf" class="an-shell">
    <OfflineBanner />
    <q-header
      v-if="!gallery.viewerOpen"
      class="an-topbar"
      :class="{ 'an-topbar--compact': collapsed }"
    >
      <div class="an-topbar__inner an-shell-width">
        <div class="an-topbar__brand">
          <strong class="an-display">Anusavary</strong>
          <span class="an-muted">{{ title }}</span>
        </div>

        <PillNav :items="navItems" />

        <div class="an-topbar__actions">
          <button
            v-if="auth.canUpload"
            type="button"
            class="an-icon-btn"
            aria-label="Upload photos"
            @click="pickPhotos"
          >
            <q-icon name="add" size="20px" />
          </button>
          <button
            v-if="canSelect"
            type="button"
            class="an-select-pill"
            @click="toggleSelect"
          >
            {{ gallery.selecting ? 'Cancel' : 'Select' }}
          </button>
          <button
            type="button"
            class="an-avatar-btn"
            :aria-label="`Account menu for ${auth.user?.name || 'you'}`"
            @click="profileOpen = true"
          >
            {{ initials }}
          </button>
        </div>
      </div>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-footer
      v-if="
        isPhone && !gallery.viewerOpen && !gallery.selecting && !hideMobileDock
      "
      class="an-mobile-dock"
    >
      <nav class="an-mobile-dock__nav" aria-label="Primary">
        <router-link
          v-for="tab in mobileTabs"
          :key="tab.to"
          :to="tab.to"
          class="an-mobile-dock__item"
          :class="{ 'is-active': mobileActive(tab) }"
        >
          <q-icon
            :name="mobileActive(tab) ? tab.icon : tab.outline"
            size="22px"
          />
          <span>{{ tab.label }}</span>
        </router-link>
      </nav>
    </q-footer>

    <div v-if="drop.active && auth.canUpload" class="an-drop-overlay">
      <div class="an-drop-overlay__card">
        <q-icon name="file_upload" size="42px" />
        <h2>Drop photos or videos to upload</h2>
        <p
          >Photos and videos stay Private until you share them. Large files
          upload in chunks.</p
        >
      </div>
    </div>

    <input
      ref="fileInput"
      class="an-file-input"
      type="file"
      :accept="fileAccept"
      multiple
      @change="onPicked"
    />
    <UploadSheet @pick="pickPhotos" />
    <UploadProgressPill />
    <ProfileSheet :open="profileOpen" @close="profileOpen = false" />
  </q-layout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute } from 'vue-router'
import OfflineBanner from '@/components/OfflineBanner.vue'
import PillNav from '@/components/PillNav.vue'
import ProfileSheet from '@/components/ProfileSheet.vue'
import UploadProgressPill from '@/components/UploadProgressPill.vue'
import UploadSheet from '@/components/UploadSheet.vue'
import { useAuthStore } from '@/stores/auth'
import { useDropStore } from '@/stores/drop'
import { useGalleryStore } from '@/stores/gallery'
import { acceptFromLimits } from '@/services/uploads'
import { useUploadStore } from '@/stores/uploads'

const $q = useQuasar()
const route = useRoute()
const auth = useAuthStore()
const gallery = useGalleryStore()
const drop = useDropStore()
const uploads = useUploadStore()
const fileInput = ref(null)
const fileAccept = computed(() =>
  acceptFromLimits(uploads.limits, { chunked: Boolean(uploads.chunked) })
)

const collapsed = ref(false)
const profileOpen = ref(false)
let dragDepth = 0

const width = computed(() => $q.screen.width)
const isPhone = computed(() => width.value < 900)
const hideMobileDock = computed(() => route.name === 'home')
const canSelect = computed(() =>
  ['timeline', 'shared', 'search', 'album-detail'].includes(route.name)
)

const initials = computed(() => {
  const name = auth.user?.name || auth.user?.email || 'A'
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

const title = computed(() => {
  if (route.name === 'home') return 'Home'
  if (route.name === 'albums' || route.name === 'album-detail') return 'Albums'
  if (route.name === 'shared') return 'Shared'
  if (route.query.scope === 'shared') return 'Shared'
  if (route.name === 'search') return 'Search'
  if (route.name === 'upload') return 'Upload'
  if (route.name === 'trash') return 'Trash'
  if (route.name === 'family') return 'Family'
  if (route.query.view === 'favorites') return 'Favorites'
  if (route.query.view === 'hidden') return 'Hidden'
  return 'Library'
})

const navItems = computed(() => [
  {
    to: '/',
    name: 'home',
    label: 'Home',
    match: 'exact',
    active: r => r.name === 'home'
  },
  {
    to: '/timeline',
    name: 'timeline',
    label: 'Library',
    active: r =>
      r.name === 'timeline' ||
      r.name === 'photo-detail' ||
      r.query.view === 'favorites'
  },
  {
    to: '/albums',
    name: 'albums',
    label: 'Albums',
    active: r => r.name === 'albums' || r.name === 'album-detail'
  },
  {
    to: '/shared',
    name: 'shared',
    label: 'Shared',
    active: r => r.name === 'shared' || r.query.scope === 'shared'
  },
  {
    to: '/search',
    name: 'search',
    label: 'Search',
    active: r => r.name === 'search'
  }
])

const mobileTabs = computed(() => [
  { to: '/', label: 'Home', icon: 'home', outline: 'o_home', name: 'home' },
  {
    to: '/timeline',
    label: 'Library',
    icon: 'photo_library',
    outline: 'o_photo_library',
    name: 'timeline'
  },
  {
    to: '/albums',
    label: 'Albums',
    icon: 'photo_album',
    outline: 'o_photo_album',
    name: 'albums'
  },
  {
    to: '/search',
    label: 'Search',
    icon: 'search',
    outline: 'o_search',
    name: 'search'
  }
])

function mobileActive(tab) {
  if (tab.name === 'home') return route.name === 'home'
  if (tab.name === 'timeline') {
    return route.name === 'timeline' || route.name === 'photo-detail'
  }
  if (tab.name === 'albums') {
    return route.name === 'albums' || route.name === 'album-detail'
  }
  if (tab.name === 'search') return route.name === 'search'
  return route.path === tab.to
}

function onScroll() {
  collapsed.value = (window.scrollY || 0) > 28
}

function toggleSelect() {
  if (gallery.selecting) gallery.clearSelect()
  else gallery.enterSelect()
}

function onDragEnter(event) {
  if (!auth.canUpload) return
  if (![...event.dataTransfer.types].includes('Files')) return
  dragDepth += 1
  drop.setActive(true)
}

function onDragOver(event) {
  if (!auth.canUpload) return
  event.preventDefault()
}

function onDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) drop.setActive(false)
}

function pickPhotos() {
  fileInput.value?.click()
}

async function onPicked(event) {
  await uploads.addFiles(event.target.files || [])
  event.target.value = ''
}

function onDrop(event) {
  if (!auth.canUpload) return
  event.preventDefault()
  dragDepth = 0
  drop.setActive(false)
  uploads.addFiles(event.dataTransfer.files)
}

watch(
  () => uploads.pickRequestId,
  (value, previous) => {
    if (value && value !== previous) pickPhotos()
  }
)

onMounted(() => {
  if (auth.canUpload) {
    uploads.loadLimits().catch(() => {})
    uploads.restoreSessions?.().catch(() => {})
  }
  const pending = drop.take()
  if (pending.length) uploads.addFiles(pending)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('dragenter', onDragEnter)
  window.addEventListener('dragover', onDragOver)
  window.addEventListener('dragleave', onDragLeave)
  window.addEventListener('drop', onDrop)
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('dragenter', onDragEnter)
  window.removeEventListener('dragover', onDragOver)
  window.removeEventListener('dragleave', onDragLeave)
  window.removeEventListener('drop', onDrop)
})
</script>

<style scoped>
.an-topbar {
  padding: calc(10px + var(--an-safe-top)) 12px 10px;
  background: transparent !important;
}

.an-topbar__inner {
  display: grid;
  grid-template-columns: minmax(120px, 1fr) auto minmax(120px, 1fr);
  align-items: center;
  gap: 12px;
}

.an-topbar__brand {
  display: grid;
  gap: 0;
  min-width: 0;
}

.an-topbar__brand strong {
  font-size: 1.15rem;
  line-height: 1.1;
}

.an-topbar__brand span {
  font-size: 0.78rem;
}

.an-topbar__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.an-icon-btn,
.an-avatar-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: var(--an-glass-strong);
  color: var(--an-ink);
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
  font: inherit;
  font-weight: 700;
  font-size: 0.78rem;
}

.an-select-pill {
  min-height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--an-radius-pill);
  background: var(--an-glass-strong);
  color: var(--an-ink);
  font: inherit;
  font-size: 0.92rem;
  font-weight: 600;
  box-shadow: var(--an-shadow-soft);
  backdrop-filter: var(--an-blur);
}

.an-mobile-dock {
  padding: 8px 12px calc(8px + var(--an-safe-bottom));
  background: transparent !important;
}

.an-mobile-dock__nav {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding: 6px;
  border-radius: 24px;
  background: var(--an-glass-strong);
  box-shadow: var(--an-shadow);
  backdrop-filter: var(--an-blur);
}

.an-mobile-dock__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 52px;
  border-radius: 18px;
  color: var(--an-muted);
  font-size: 0.68rem;
  font-weight: 600;
  text-decoration: none;
}

.an-mobile-dock__item.is-active {
  color: var(--an-ink);
  background: rgba(17, 17, 17, 0.06);
}

body.body--dark .an-mobile-dock__item.is-active {
  background: rgba(255, 255, 255, 0.08);
}

.an-drop-overlay {
  position: fixed;
  inset: 0;
  z-index: 8000;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8px);
}

.an-drop-overlay__card {
  width: min(420px, calc(100% - 32px));
  padding: 28px 20px;
  border-radius: var(--an-radius);
  background: var(--an-glass-strong);
  backdrop-filter: var(--an-blur);
  text-align: center;
  box-shadow: var(--an-shadow);
}

.an-drop-overlay__card h2 {
  margin: 10px 0 6px;
  font-size: 20px;
}

.an-file-input {
  display: none;
}

@media (max-width: 899px) {
  .an-topbar__inner {
    grid-template-columns: 1fr auto;
  }

  .an-topbar__inner :deep(.an-pill-nav) {
    display: none;
  }

  .an-topbar__brand span {
    display: none;
  }
}

@media (min-width: 900px) {
  .an-mobile-dock {
    display: none;
  }
}
</style>
