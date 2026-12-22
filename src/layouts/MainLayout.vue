<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="an-header" bordered>
      <q-toolbar>
        <q-btn
          v-if="isCompact"
          flat
          dense
          round
          icon="menu"
          aria-label="Open more"
          to="/more"
        />
        <q-toolbar-title class="an-display an-brand">Anusavary</q-toolbar-title>
        <ThemeToggle />
        <q-btn
          v-if="!isCompact"
          flat
          no-caps
          :label="auth.user?.name || 'Account'"
        >
          <q-menu>
            <q-list style="min-width: 180px">
              <q-item>
                <q-item-section>
                  <q-item-label>{{ auth.user?.email }}</q-item-label>
                  <q-item-label caption>{{ auth.roleLabel }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-separator />
              <q-item clickable v-close-popup @click="signOut">
                <q-item-section>Sign out</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-if="!isCompact"
      show-if-above
      bordered
      :width="260"
      class="an-drawer"
    >
      <div class="an-drawer__intro">
        <p class="an-display">Family archive</p>
        <p class="an-muted">{{ auth.roleLabel }}</p>
      </div>
      <q-list padding>
        <q-item
          v-for="item in drawerItems"
          :key="item.to"
          clickable
          v-ripple
          :to="item.to"
          exact
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" />
          </q-item-section>
          <q-item-section>{{ item.label }}</q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-footer v-if="isCompact" bordered class="an-footer">
      <nav class="an-bottom-nav" aria-label="Primary">
        <router-link
          v-for="tab in tabItems"
          :key="tab.to"
          :to="tab.to"
          class="an-bottom-nav__item"
        >
          <q-icon :name="tab.icon" size="22px" />
          <span>{{ tab.label }}</span>
        </router-link>
      </nav>
    </q-footer>
  </q-layout>
</template>

<script setup>
import { computed } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'

const $q = useQuasar()
const router = useRouter()
const auth = useAuthStore()

const isCompact = computed(() => $q.screen.lt.md)

const drawerItems = computed(() => {
  const items = [
    { to: '/timeline', label: 'Timeline', icon: 'photo_library' },
    { to: '/albums', label: 'Albums', icon: 'photo_album' },
    { to: '/shared', label: 'Shared with me', icon: 'group' },
    { to: '/search', label: 'Search', icon: 'search' }
  ]
  if (auth.canUpload) {
    items.push({ to: '/upload', label: 'Upload', icon: 'upload' })
  }
  items.push({ to: '/trash', label: 'Trash', icon: 'delete' })
  if (auth.isAdmin) {
    items.push({ to: '/family', label: 'Family', icon: 'manage_accounts' })
  }
  return items
})

const tabItems = computed(() => {
  const items = [
    { to: '/timeline', label: 'Timeline', icon: 'photo_library' },
    { to: '/albums', label: 'Albums', icon: 'photo_album' },
    { to: '/search', label: 'Search', icon: 'search' }
  ]
  if (auth.canUpload) {
    items.push({ to: '/upload', label: 'Upload', icon: 'upload' })
  }
  items.push({ to: '/more', label: 'More', icon: 'more_horiz' })
  return items
})

async function signOut() {
  await auth.logout()
  await router.push({ name: 'login' })
}
</script>

<style scoped>
.an-header,
.an-footer,
.an-drawer {
  background: var(--an-surface);
}

.an-brand {
  font-size: 1.25rem;
}

.an-drawer__intro {
  padding: var(--an-space-5) var(--an-space-4) var(--an-space-2);
}

.an-drawer__intro p {
  margin: 0;
}

.an-footer {
  padding-bottom: env(safe-area-inset-bottom);
}

.an-bottom-nav {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  min-height: 64px;
}

.an-bottom-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 44px;
  padding: 6px 2px;
  color: var(--an-muted);
  font-size: 0.7rem;
  line-height: 1.1;
  text-decoration: none;
}

.an-bottom-nav__item.router-link-active {
  color: var(--an-terracotta);
}
</style>
