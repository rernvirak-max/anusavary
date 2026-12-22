<template>
  <q-layout view="lHh Lpr lFf" class="an-shell">
    <q-header
      v-if="!gallery.viewerOpen"
      class="an-topbar"
      :class="{
        'an-topbar--compact': collapsed && !isDesktop,
        'an-topbar--desktop': isDesktop
      }"
    >
      <template v-if="isDesktop">
        <div class="an-desktop-bar">
          <form class="an-desktop-search" @submit.prevent="goSearch">
            <q-icon name="search" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Search photos"
            />
          </form>
          <div class="an-desktop-actions">
            <button
              v-if="auth.canUpload"
              type="button"
              class="an-icon-btn"
              aria-label="Upload photos"
              @click="pickPhotos"
            >
              <q-icon name="add" size="22px" />
            </button>
            <button
              type="button"
              class="an-icon-btn"
              aria-label="Open settings"
              @click="profileOpen = true"
            >
              •••
            </button>
            <button
              v-if="canSelect"
              type="button"
              class="an-select-pill"
              @click="toggleSelect"
            >
              {{ gallery.selecting ? 'Cancel' : 'Select' }}
            </button>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="an-topbar__row">
          <div class="an-topbar__left">
            <button
              v-if="isTablet"
              type="button"
              class="an-icon-btn"
              aria-label="Toggle sidebar"
              @click="tabletRailOpen = !tabletRailOpen"
            >
              <q-icon name="menu" />
            </button>
            <button
              v-if="auth.canUpload"
              type="button"
              class="an-icon-btn"
              aria-label="Upload photos"
              @click="pickPhotos"
            >
              <q-icon name="add" size="22px" />
            </button>
          </div>
          <strong v-if="collapsed" class="an-topbar__compact-title">{{
            title
          }}</strong>
          <div class="an-topbar__actions">
            <button
              type="button"
              class="an-icon-btn"
              aria-label="Open settings"
              @click="profileOpen = true"
            >
              •••
            </button>
            <button
              v-if="canSelect"
              type="button"
              class="an-select-pill"
              @click="toggleSelect"
            >
              {{ gallery.selecting ? 'Cancel' : 'Select' }}
            </button>
          </div>
        </div>
        <h1 v-if="!collapsed" class="an-topbar__title">{{ title }}</h1>
      </template>
    </q-header>

    <q-drawer
      v-if="showRail && !gallery.viewerOpen"
      :model-value="true"
      :breakpoint="0"
      :width="railWidth"
      class="an-rail"
      :class="{ 'an-rail--wide': isDesktop || tabletRailOpen }"
      bordered
    >
      <div class="an-rail__brand">
        {{ isDesktop || tabletRailOpen ? 'Anusavary' : 'A' }}
      </div>
      <nav class="an-rail__nav" aria-label="Primary">
        <router-link
          v-for="item in railItems"
          :key="item.to"
          :to="item.to"
          class="an-rail__item"
          :class="{ 'is-active': railActive(item) }"
        >
          <q-icon :name="item.icon" size="22px" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
      <div v-if="isDesktop || tabletRailOpen" class="an-rail__foot">
        <p class="an-muted"
          >Storage usage will appear here when the archive API reports it.</p
        >
        <button type="button" class="an-rail__user" @click="profileOpen = true">
          <span>
            <strong>{{ auth.user?.name }}</strong>
            <small>{{ auth.roleLabel }}</small>
          </span>
        </button>
      </div>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-footer
      v-if="isPhone && !gallery.viewerOpen && !gallery.selecting"
      class="an-tabbar"
    >
      <nav class="an-tabbar__nav" aria-label="Primary">
        <router-link
          v-for="tab in tabItems"
          :key="tab.to"
          :to="tab.to"
          class="an-tabbar__item"
        >
          <q-icon
            :name="route.path.startsWith(tab.to) ? tab.icon : tab.outline"
            size="24px"
          />
          <span>{{ tab.label }}</span>
        </router-link>
      </nav>
    </q-footer>

    <div v-if="drop.active && auth.canUpload" class="an-drop-overlay">
      <div class="an-drop-overlay__card">
        <q-icon name="file_upload" size="42px" />
        <h2>Drop photos to upload</h2>
        <p>JPEG, PNG, HEIC, TIFF and WebP. New uploads stay Private.</p>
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
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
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
const router = useRouter()
const auth = useAuthStore()
const gallery = useGalleryStore()
const drop = useDropStore()
const uploads = useUploadStore()
const fileInput = ref(null)
const fileAccept = computed(() => acceptFromLimits(uploads.limits))

const collapsed = ref(false)
const profileOpen = ref(false)
const tabletRailOpen = ref(false)
const searchQuery = ref('')
let dragDepth = 0

const width = computed(() => $q.screen.width)
const isPhone = computed(() => width.value < 820)
const isTablet = computed(() => width.value >= 820 && width.value < 1024)
const isDesktop = computed(() => width.value >= 1024)
const showRail = computed(() => !isPhone.value)
const canSelect = computed(() =>
  ['timeline', 'shared', 'search', 'album-detail'].includes(route.name)
)
const railWidth = computed(() => {
  if (isDesktop.value) return 248
  return tabletRailOpen.value ? 220 : 84
})

const title = computed(() => {
  if (route.name === 'albums' || route.name === 'album-detail') return 'Albums'
  if (route.name === 'shared') return 'Shared'
  if (route.query.scope === 'shared') return 'Shared'
  if (route.name === 'search') return 'Search'
  if (route.name === 'upload') return 'Upload'
  if (route.name === 'trash') return 'Trash'
  if (route.name === 'family') return 'Family'
  if (route.query.view === 'favorites') return 'Favorites'
  return 'Library'
})

const tabItems = computed(() => [
  {
    to: '/timeline',
    label: 'Photos',
    icon: 'photo_library',
    outline: 'o_photo_library'
  },
  {
    to: '/albums',
    label: 'Albums',
    icon: 'photo_album',
    outline: 'o_photo_album'
  },
  { to: '/shared', label: 'Shared', icon: 'group', outline: 'o_group' },
  { to: '/search', label: 'Search', icon: 'search', outline: 'o_search' }
])

const railItems = computed(() => [
  { to: '/timeline', label: 'My photos', icon: 'o_photo_library' },
  { to: '/search', label: 'Search', icon: 'o_search' },
  { to: '/albums', label: 'Albums', icon: 'o_photo_album' },
  { to: '/shared', label: 'Shared', icon: 'o_group' },
  { to: '/timeline?view=favorites', label: 'Favorites', icon: 'o_favorite' },
  { to: '/trash', label: 'Trash', icon: 'o_delete' }
])

function onScroll() {
  collapsed.value = (window.scrollY || 0) > 28
}

function goSearch() {
  router.push({ name: 'search', query: { q: searchQuery.value } })
}

function toggleSelect() {
  if (gallery.selecting) gallery.clearSelect()
  else gallery.enterSelect()
}

function railActive(item) {
  if (item.label === 'Favorites') {
    return route.path === '/timeline' && route.query.view === 'favorites'
  }
  if (item.label === 'My photos') {
    return (
      route.path === '/timeline' &&
      route.query.view !== 'favorites' &&
      route.query.scope !== 'shared' &&
      route.query.scope !== 'all'
    )
  }
  if (item.label === 'Shared') {
    return route.path === '/shared' || route.query.scope === 'shared'
  }
  if (item.label === 'Search') return route.path === '/search'
  if (item.label === 'Albums') return route.path.startsWith('/albums')
  return route.path === item.to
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

onMounted(() => {
  if (auth.canUpload) uploads.loadLimits().catch(() => {})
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
  padding: var(--an-safe-top) 12px 6px;
}

.an-topbar--desktop {
  padding: 8px 16px;
}

.an-desktop-bar {
  display: grid;
  grid-template-columns: minmax(280px, 560px) auto;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 44px;
}

.an-desktop-search {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  background: var(--an-fill);
  color: var(--an-muted);
}

.an-desktop-search input {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--an-ink);
  font: inherit;
  outline: none;
}

.an-desktop-actions,
.an-topbar__left,
.an-topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.an-topbar__row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  min-height: 44px;
}

.an-topbar__actions {
  justify-content: flex-end;
}

.an-topbar__compact-title {
  font-size: 17px;
  font-weight: 600;
}

.an-topbar__title {
  margin: 2px 4px 4px;
  font-size: 34px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.03em;
}

.an-text-btn {
  min-height: 44px;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: var(--an-blue);
  font: inherit;
  font-size: 17px;
}

.an-icon-btn {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  min-height: 32px;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--an-fill) 88%, transparent);
  color: var(--an-blue);
  backdrop-filter: blur(16px);
}

.an-select-pill {
  min-height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-fill) 88%, transparent);
  color: var(--an-ink);
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  backdrop-filter: blur(16px);
}

.an-rail {
  background: var(--an-grouped);
}

.an-rail__brand {
  padding: 20px 18px 8px;
  font-size: 22px;
  font-weight: 700;
}

.an-rail:not(.an-rail--wide) .an-rail__brand {
  text-align: center;
  padding: 20px 0 8px;
}

.an-rail__nav {
  display: grid;
  gap: 2px;
  padding: 8px;
}

.an-rail__item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 10px;
  color: var(--an-ink);
  text-decoration: none;
}

.an-rail:not(.an-rail--wide) .an-rail__item {
  justify-content: center;
  padding: 0;
}

.an-rail:not(.an-rail--wide) .an-rail__item span {
  display: none;
}

.an-rail__item.is-active {
  background: color-mix(in srgb, var(--an-blue) 14%, transparent);
  color: var(--an-blue);
}

.an-rail__foot {
  margin-top: auto;
  padding: 16px;
}

.an-rail__foot p {
  margin: 0 0 12px;
  font-size: 0.8rem;
  line-height: 1.4;
}

.an-rail__user {
  display: flex;
  align-items: center;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
}

.an-rail__user small {
  display: block;
  color: var(--an-muted);
}

.an-tabbar {
  padding-bottom: var(--an-safe-bottom);
  border-top: 0.5px solid var(--an-line);
}

.an-tabbar__nav {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-height: 49px;
}

.an-tabbar__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-height: 49px;
  color: var(--an-muted);
  font-size: 10px;
  text-decoration: none;
}

.an-tabbar__item.router-link-active {
  color: var(--an-blue);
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
  border-radius: 14px;
  background: var(--an-surface);
  text-align: center;
}

.an-drop-overlay__card h2 {
  margin: 10px 0 6px;
  font-size: 20px;
}

.an-file-input {
  display: none;
}
</style>
