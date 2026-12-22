<template>
  <q-page class="an-gallery-page an-page">
    <AppPageHeader
      eyebrow="Admin"
      title="Family"
      description="Invite relatives, set roles, and review pending invites. New invites default to Member and expire after 7 days."
    />

    <section class="an-surface an-family-card">
      <h2 class="an-display">Create an invite</h2>
      <p class="an-muted">
        The link works once. If you do not choose a role, the person joins as a
        Member.
      </p>
      <div class="an-family-invite">
        <q-select
          v-model="role"
          outlined
          emit-value
          map-options
          label="Role"
          :options="roleOptions"
        />
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Create invite link"
          :loading="creating"
          @click="createInvite"
        />
      </div>
      <p v-if="inviteMessage" class="an-muted">{{ inviteMessage }}</p>
    </section>

    <section class="q-mt-lg">
      <h2 class="an-display">Members</h2>
      <div v-if="loading" class="an-skeleton an-family-skeleton" />
      <AppEmptyState
        v-else-if="error"
        icon="cloud_off"
        title="The family list could not be loaded"
        :body="error"
      >
        <template #actions>
          <q-btn
            color="primary"
            unelevated
            no-caps
            label="Try again"
            @click="load"
          />
        </template>
      </AppEmptyState>
      <AppEmptyState
        v-else-if="items.length === 0"
        icon="manage_accounts"
        title="No family members to show yet"
        body="Signed-in family members, their roles, and pending or expired invites will be listed here."
      />
      <q-list v-else bordered class="an-surface">
        <q-item v-for="member in items" :key="member.id || member.email">
          <q-item-section>
            <q-item-label>{{ member.name || member.email }}</q-item-label>
            <q-item-label caption>
              {{ member.email }} · {{ member.role || 'member' }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </section>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import { getJson, useArchiveList } from '@/composables/useArchiveList'
import { api, apiErrorMessage, ensureCsrf } from '@/services/api'

const role = ref('member')
const creating = ref(false)
const inviteMessage = ref('')
const roleOptions = [
  { label: 'Member', value: 'member' },
  { label: 'Viewer', value: 'viewer' },
  { label: 'Admin', value: 'admin' }
]

const { items, loading, error, load } = useArchiveList(
  () => getJson('/api/users'),
  'The family list could not be loaded.'
)

async function createInvite() {
  creating.value = true
  inviteMessage.value = ''
  try {
    await ensureCsrf()
    const { data } = await api.post('/api/invitations', { role: role.value })
    inviteMessage.value =
      data?.url ||
      data?.link ||
      'Invite created. Copy the link from the API response.'
  } catch (err) {
    inviteMessage.value = apiErrorMessage(
      err,
      'The invite could not be created. The invitations API may not be ready yet.'
    )
  } finally {
    creating.value = false
  }
}
</script>

<style scoped>
.an-family-card {
  padding: var(--an-space-5);
}

.an-family-card h2,
h2.an-display {
  margin: 0 0 var(--an-space-2);
  font-size: 1.3rem;
}

.an-family-invite {
  display: grid;
  gap: var(--an-space-3);
  margin-top: var(--an-space-4);
}

@media (min-width: 820px) {
  .an-family-invite {
    grid-template-columns: minmax(0, 220px) auto;
    align-items: center;
  }
}

.an-family-skeleton {
  height: 160px;
}
</style>
