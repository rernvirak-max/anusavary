<template>
  <q-layout view="lHh Lpr lFf" class="an-shell">
    <q-header
      v-if="!gallery.viewerOpen"
      class="an-topbar"
      :class="{
        'an-topbar--compact': collapsed && isPhone,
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
              placeholder="Search photos, people, places"
            />
          </form>
          <q-btn
            v-if="auth.canUpload"
            class="an-desktop-upload"
            unelevated
            no-caps
            icon="upload"
            label="Upload"
            @click="pickPhotos"
          />
          <button
            type="button"
            class="an-avatar"
            aria-label="Open profile and settings"
            @click="profileOpen = true"
          >
            {{ initials }}
          </button>
        </div>
      </template>
      <template v-else>
        <div class="an-topbar__row">
          <button
            v-if="isTablet"
            type="button"
            class="an-rail-toggle"
            aria-label="Toggle sidebar"
            @click="tabletRailOpen = !tabletRailOpen"
          >
            <q-icon name="menu" />
          </button>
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
      <div class="an-rail__brand an-display">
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
          <span class="an-avatar">{{ initials }}</span>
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

    <q-btn
      v-if="
        auth.canUpload &&
        !gallery.selecting &&
        !gallery.viewerOpen &&
        !isDesktop
      "
      class="an-fab"
      round
      unelevated
      icon="add"
      aria-label="Upload photos"
      @click="pickPhotos"
    />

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
          <span class="an-tabbar__pill">
            <q-icon
              :name="route.path.startsWith(tab.to) ? tab.icon : tab.outline"
              size="22px"
            />
          </span>
          <span>{{ tab.label }}</span>
        </router-link>
      </nav>
    </q-footer>

    <div v-if="drop.active && auth.canUpload" class="an-drop-overlay">
      <div class="an-drop-overlay__card">
        <q-icon name="file_upload" size="42px" />
        <h2 class="an-display">Drop photos to upload</h2>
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
const railWidth = computed(() => {
  if (isDesktop.value) return 248
  return tabletRailOpen.value ? 220 : 84
})

const title = computed(() => {
  if (route.name === 'albums' || route.name === 'album-detail') return 'Albums'
  if (route.name === 'shared') return 'Shared with me'
  if (route.query.scope === 'shared') return 'Shared with me'
  if (route.name === 'search') return 'Search'
  if (route.name === 'upload') return 'Upload'
  if (route.name === 'trash') return 'Trash'
  if (route.name === 'family') return 'Family'
  if (route.query.view === 'favorites') return 'Favorites'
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
  { to: '/timeline', label: 'My photos', icon: 'photo_library' },
  { to: '/search', label: 'Explore', icon: 'search' },
  { to: '/albums', label: 'Albums', icon: 'photo_album' },
  { to: '/shared', label: 'Shared with me', icon: 'group' },
  { to: '/timeline?view=favorites', label: 'Favorites', icon: 'favorite' },
  { to: '/trash', label: 'Trash', icon: 'delete' }
])

function onScroll() {
  collapsed.value = (window.scrollY || 0) > 28
}

function goSearch() {
  router.push({ name: 'search', query: { q: searchQuery.value } })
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
  if (item.label === 'Shared with me') {
    return route.path === '/shared' || route.query.scope === 'shared'
  }
  if (item.label === 'Explore') return route.path === '/search'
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
  padding: var(--an-safe-top) 16px 8px;
}

.an-topbar--desktop {
  padding: 10px 20px;
}

.an-desktop-bar {
  display: grid;
  grid-template-columns: auto minmax(280px, 560px) auto;
  align-items: center;
  gap: 16px;
  min-height: 52px;
}

.an-desktop-search {
  grid-column: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--an-surface);
  box-shadow: var(--an-shadow);
}

.an-desktop-search input {
  flex: 1;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  outline: none;
}

.an-desktop-upload {
  grid-column: 3;
  justify-self: end;
  margin-right: 48px;
  background: linear-gradient(145deg, #c46a4a, #8c4a32);
  color: white;
}

.an-topbar--desktop .an-desktop-bar {
  position: relative;
}

.an-topbar--desktop .an-avatar {
  position: absolute;
  right: 0;
  top: 8px;
}

.an-desktop-bar .an-avatar {
  justify-self: end;
}

.an-topbar__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 36px;
}

.an-topbar__wordmark {
  margin: 0 auto 0 0;
  font-size: 0.95rem;
  color: var(--an-brass);
}

.an-topbar__title {
  margin: 4px 0 0;
  font-size: 2.15rem;
  line-height: 1;
}

.an-topbar--compact .an-topbar__title {
  font-size: 1.15rem;
}

.an-avatar,
.an-rail-toggle {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--an-terracotta), var(--an-brass));
  color: white;
  font-weight: 700;
}

.an-rail-toggle {
  background: transparent;
  color: var(--an-ink);
}

.an-rail {
  background: var(--an-paper);
  display: flex;
  flex-direction: column;
}

.an-rail__brand {
  padding: 20px 18px 8px;
  font-size: 1.35rem;
}

.an-rail:not(.an-rail--wide) .an-rail__brand {
  text-align: center;
  padding: 20px 0 8px;
}

.an-rail__nav {
  display: grid;
  gap: 4px;
  padding: 8px;
}

.an-rail__item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 12px;
  color: var(--an-muted);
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
  background: color-mix(in srgb, var(--an-terracotta) 14%, transparent);
  color: var(--an-terracotta);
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
  gap: 10px;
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

.an-tabbar__pill {
  display: grid;
  place-items: center;
  min-width: 52px;
  height: 30px;
  border-radius: 999px;
}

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

.an-drop-overlay {
  position: fixed;
  inset: 0;
  z-index: 8000;
  display: grid;
  place-items: center;
  background: rgba(20, 14, 10, 0.46);
  backdrop-filter: blur(8px);
}

.an-drop-overlay__card {
  width: min(420px, calc(100% - 32px));
  padding: 32px 24px;
  border-radius: 24px;
  background: var(--an-surface);
  text-align: center;
  box-shadow: var(--an-shadow);
}

.an-drop-overlay__card h2 {
  margin: 10px 0 6px;
}

.an-file-input {
  display: none;
}
</style>
