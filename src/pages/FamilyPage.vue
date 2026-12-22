<template>
  <q-page class="an-gallery-page an-page an-family">
    <p class="an-muted an-family-lead">
      Invite relatives, set roles, and review pending invites. New invites
      default to Member.
    </p>

    <section class="an-family-card">
      <h2>Create an invite</h2>
      <p class="an-muted">
        The link works once. If you do not choose a role, the person joins as a
        Member.
      </p>
      <div class="an-family-invite">
        <div class="an-family-roles" role="radiogroup" aria-label="Invite role">
          <button
            v-for="option in roleOptions"
            :key="option.value"
            type="button"
            :class="{ 'is-on': role === option.value }"
            @click="role = option.value"
          >
            {{ option.label }}
          </button>
        </div>
        <q-btn
          color="primary"
          unelevated
          no-caps
          label="Create invite link"
          :loading="creating"
          @click="createInvite"
        />
      </div>
      <div v-if="createdInvite?.url" class="an-family-link">
        <p>{{ createdInvite.url }}</p>
        <div>
          <q-btn flat no-caps label="Copy link" @click="copyLink" />
          <q-btn flat no-caps label="Share link" @click="shareLink" />
        </div>
      </div>
      <p v-if="inviteMessage" class="an-muted">{{ inviteMessage }}</p>
    </section>

    <section class="an-family-section">
      <h2>Members</h2>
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
        v-else-if="members.length === 0"
        icon="manage_accounts"
        title="No family members to show yet"
        body="Signed-in family members and their roles will be listed here."
      />
      <ul v-else class="an-family-list an-group">
        <li v-for="member in members" :key="member.id">
          <div>
            <strong>{{ member.name }}</strong>
            <small>{{ member.email }}</small>
          </div>
          <div
            class="an-family-roles"
            role="radiogroup"
            :aria-label="`Role for ${member.name}`"
          >
            <button
              v-for="option in memberRoles"
              :key="option.value"
              type="button"
              :class="{ 'is-on': member.role === option.value }"
              @click="changeRole(member, option.value)"
            >
              {{ option.label }}
            </button>
          </div>
          <button
            type="button"
            class="an-family-remove"
            @click="askRemove(member)"
          >
            Remove
          </button>
        </li>
      </ul>
    </section>

    <section class="an-family-section">
      <h2>Invites</h2>
      <p v-if="!invites.length" class="an-muted">
        Pending and expired invites will appear here.
      </p>
      <ul v-else class="an-family-list an-group">
        <li v-for="invite in invites" :key="invite.id">
          <div>
            <strong>{{ roleLabel(invite.role) }} invite</strong>
            <small>{{ invite.status }}</small>
          </div>
          <button
            v-if="invite.status === 'pending' || invite.status === 'expired'"
            type="button"
            @click="revoke(invite)"
          >
            Revoke
          </button>
        </li>
      </ul>
    </section>

    <div v-if="removing" class="an-confirm" @click.self="removing = null">
      <section
        class="an-confirm__panel"
        role="dialog"
        aria-label="Remove member"
      >
        <h2>Remove {{ removing.name }}?</h2>
        <p>
          Their photos and albums will transfer to the Admin. This cannot be
          undone from this screen.
        </p>
        <div class="an-confirm__actions">
          <button type="button" @click="removing = null">Cancel</button>
          <button type="button" class="is-danger" @click="confirmRemove">
            Remove
          </button>
        </div>
      </section>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import AppEmptyState from '@/components/AppEmptyState.vue'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import {
  createInvite as createInviteRequest,
  loadFamily,
  removeMember,
  revokeInvite,
  updateMemberRole
} from '@/services/family'

const $q = useQuasar()
const role = ref('member')
const creating = ref(false)
const inviteMessage = ref('')
const createdInvite = ref(null)
const members = ref([])
const invites = ref([])
const loading = ref(true)
const error = ref('')
const removing = ref(null)
const roleOptions = [
  { label: 'Member', value: 'member' },
  { label: 'Viewer', value: 'viewer' }
]
const memberRoles = [
  { label: 'Admin', value: 'admin' },
  { label: 'Member', value: 'member' },
  { label: 'Viewer', value: 'viewer' }
]

function roleLabel(value) {
  if (value === 'admin') return 'Admin'
  if (value === 'viewer') return 'Viewer'
  return 'Member'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const family = await loadFamily()
    members.value = family.members
    invites.value = family.invitations.filter(
      invite => invite.status !== 'accepted'
    )
  } catch (err) {
    members.value = []
    invites.value = []
    error.value = apiErrorMessage(err, 'The family list could not be loaded.')
  } finally {
    loading.value = false
  }
}

async function createInvite() {
  creating.value = true
  inviteMessage.value = ''
  try {
    await ensureCsrf()
    createdInvite.value = await createInviteRequest(role.value)
    inviteMessage.value = createdInvite.value?.url
      ? 'Invite created. Copy or share the link.'
      : 'Invite created.'
    await load()
  } catch (err) {
    inviteMessage.value = apiErrorMessage(
      err,
      'The invite could not be created.'
    )
  } finally {
    creating.value = false
  }
}

async function copyLink() {
  if (!createdInvite.value?.url) return
  await navigator.clipboard.writeText(createdInvite.value.url)
  $q.notify({ message: 'Invite link copied.', color: 'dark' })
}

async function shareLink() {
  if (!createdInvite.value?.url) return
  if (navigator.share) {
    await navigator.share({
      title: 'Anusavary invite',
      url: createdInvite.value.url
    })
    return
  }
  await copyLink()
}

async function changeRole(member, nextRole) {
  try {
    await ensureCsrf()
    await updateMemberRole(member.id, nextRole)
    member.role = nextRole
  } catch (err) {
    $q.notify({
      message: apiErrorMessage(err, 'The role could not be changed.'),
      color: 'dark'
    })
  }
}

function askRemove(member) {
  removing.value = member
}

async function confirmRemove() {
  const member = removing.value
  removing.value = null
  if (!member) return
  try {
    await ensureCsrf()
    await removeMember(member.id)
    members.value = members.value.filter(item => item.id !== member.id)
  } catch (err) {
    $q.notify({
      message: apiErrorMessage(err, 'The member could not be removed.'),
      color: 'dark'
    })
  }
}

async function revoke(invite) {
  try {
    await ensureCsrf()
    await revokeInvite(invite.id)
    invites.value = invites.value.filter(item => item.id !== invite.id)
  } catch (err) {
    $q.notify({
      message: apiErrorMessage(err, 'The invite could not be revoked.'),
      color: 'dark'
    })
  }
}

onMounted(load)
</script>

<style scoped>
.an-family-lead {
  margin: 8px 16px 0;
}

.an-family-card,
.an-family-section {
  margin-top: 20px;
}

.an-family-card {
  margin: 12px 16px;
  padding: 16px;
  border-radius: 12px;
  background: var(--an-row);
}

.an-family h2 {
  margin: 0 0 8px;
  font-size: 1.2rem;
  font-weight: 600;
}

.an-family-invite {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

.an-family-roles {
  display: grid;
  grid-auto-flow: column;
  gap: 2px;
  padding: 2px;
  border-radius: 9px;
  background: var(--an-fill);
}

.an-family-roles button,
.an-family-list button {
  min-height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
}

.an-family-roles button.is-on {
  background: var(--an-paper);
}

.an-family-remove {
  color: var(--an-red) !important;
}

.an-family-link {
  margin-top: 12px;
  word-break: break-all;
}

.an-family-list {
  list-style: none;
  margin: 12px 16px;
  padding: 0;
}

.an-family-list li {
  display: grid;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 0.5px solid var(--an-line);
}

.an-family-list li:last-child {
  border-bottom: 0;
}

.an-family-list small {
  display: block;
  color: var(--an-muted);
}

.an-role {
  width: fit-content;
  padding: 4px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--an-brass) 22%, transparent);
  font-size: 0.82rem;
  font-weight: 600;
}

.an-family-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.an-family-skeleton {
  height: 160px;
}

.an-confirm {
  position: fixed;
  inset: 0;
  z-index: 7800;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
}

.an-confirm__panel {
  width: 100%;
  padding: 20px 16px calc(16px + var(--an-safe-bottom));
  border-radius: 12px 12px 0 0;
  background: var(--an-surface);
}

.an-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.an-confirm__actions button {
  min-height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.an-confirm__actions .is-danger {
  background: transparent;
  color: var(--an-red);
}

@media (min-width: 820px) {
  .an-confirm {
    align-items: center;
  }

  .an-confirm__panel {
    width: min(420px, calc(100% - 48px));
    border-radius: 12px;
  }

  .an-family-list li {
    grid-template-columns: 1fr auto auto;
    align-items: center;
  }
}
</style>
