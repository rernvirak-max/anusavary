<template>
  <q-page class="an-gallery-page an-page">
    <AppPageHeader
      eyebrow="Account"
      title="More"
      :description="`${auth.user?.name || 'Signed in'} · ${auth.roleLabel}`"
    />

    <q-list bordered class="an-surface">
      <q-item clickable v-ripple to="/shared">
        <q-item-section avatar>
          <q-icon name="group" />
        </q-item-section>
        <q-item-section>Shared with me</q-item-section>
      </q-item>
      <q-item clickable v-ripple to="/trash">
        <q-item-section avatar>
          <q-icon name="delete" />
        </q-item-section>
        <q-item-section>Trash</q-item-section>
      </q-item>
      <q-item v-if="auth.isAdmin" clickable v-ripple to="/family">
        <q-item-section avatar>
          <q-icon name="manage_accounts" />
        </q-item-section>
        <q-item-section>Family</q-item-section>
      </q-item>
      <q-separator />
      <q-item>
        <q-item-section>
          <q-item-label>{{ auth.user?.email }}</q-item-label>
          <q-item-label caption>
            The Admin can see and moderate all photos, including private ones.
          </q-item-label>
        </q-item-section>
      </q-item>
      <q-item clickable v-ripple @click="signOut">
        <q-item-section avatar>
          <q-icon name="logout" />
        </q-item-section>
        <q-item-section>Sign out</q-item-section>
      </q-item>
    </q-list>
  </q-page>
</template>

<script setup>
import { useRouter } from 'vue-router'
import AppPageHeader from '@/components/AppPageHeader.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

async function signOut() {
  await auth.logout()
  await router.push({ name: 'login' })
}
</script>
