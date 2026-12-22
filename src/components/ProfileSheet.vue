<template>
  <div v-if="open" class="an-sheet" @click.self="$emit('close')">
    <section
      class="an-sheet__panel"
      role="dialog"
      aria-label="Profile and settings"
    >
      <div class="an-sheet__handle" />
      <div class="an-sheet__who">
        <div class="an-sheet__avatar">{{ initials }}</div>
        <div>
          <strong>{{ auth.user?.name }}</strong>
          <p class="an-muted">{{ auth.user?.email }} · {{ auth.roleLabel }}</p>
        </div>
      </div>
      <p class="an-muted an-sheet__note">
        The Admin can see and moderate all photos, including private ones.
      </p>
      <div class="an-sheet__theme">
        <span>Appearance</span>
        <ThemeToggle />
      </div>
      <p class="an-muted an-sheet__filter-label">Library</p>
      <button type="button" class="an-sheet__row" @click="go('/timeline')">
        My photos
      </button>
      <button
        type="button"
        class="an-sheet__row"
        @click="go('/timeline?scope=shared')"
      >
        Shared with me
      </button>
      <button
        type="button"
        class="an-sheet__row"
        @click="go('/timeline?scope=all')"
      >
        All photos
      </button>
      <button type="button" class="an-sheet__row" @click="go('/trash')">
        <q-icon name="delete" /> Trash
      </button>
      <button
        v-if="auth.isAdmin"
        type="button"
        class="an-sheet__row"
        @click="go('/family')"
      >
        <q-icon name="manage_accounts" /> Family
      </button>
      <button type="button" class="an-sheet__row" @click="signOut">
        <q-icon name="logout" /> Sign out
      </button>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'

defineProps({
  open: { type: Boolean, default: false }
})
const emit = defineEmits(['close'])

const auth = useAuthStore()
const router = useRouter()

const initials = computed(() => {
  const name = auth.user?.name || auth.user?.email || 'A'
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

function go(path) {
  emit('close')
  router.push(path)
}

async function signOut() {
  emit('close')
  await auth.logout()
  await router.push({ name: 'login' })
}
</script>

<style scoped>
.an-sheet {
  position: fixed;
  inset: 0;
  z-index: 5000;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: flex-end;
}

.an-sheet__panel {
  width: 100%;
  padding: 10px 18px calc(20px + var(--an-safe-bottom));
  border-radius: 12px 12px 0 0;
  background: var(--an-grouped);
  box-shadow: var(--an-shadow);
}

.an-sheet__handle {
  width: 42px;
  height: 5px;
  margin: 4px auto 16px;
  border-radius: 999px;
  background: var(--an-line);
}

.an-sheet__who {
  display: flex;
  gap: 12px;
  align-items: center;
}

.an-sheet__avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--an-blue);
  color: white;
  font-weight: 700;
}

.an-sheet__who p,
.an-sheet__note {
  margin: 4px 0 0;
  line-height: 1.45;
}

.an-sheet__theme,
.an-sheet__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 48px;
  margin-top: 8px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}

.an-sheet__row {
  justify-content: flex-start;
  gap: 10px;
}

@media (min-width: 1024px) {
  .an-sheet {
    align-items: center;
    justify-content: center;
  }

  .an-sheet__panel {
    width: min(420px, calc(100% - 48px));
    border-radius: 24px;
  }
}
</style>
