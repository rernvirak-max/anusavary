<template>
  <q-page class="an-invite">
    <div class="an-invite__card">
      <p class="an-invite__eyebrow">Family invite</p>
      <h1 class="an-display">Join Anusavary</h1>
      <p class="an-muted">
        Set your name, email, and password to open the family archive. This
        invite works once.
      </p>
      <p v-if="loadError" class="an-invite__error" role="alert">{{
        loadError
      }}</p>
      <q-form v-else class="an-invite__form" @submit.prevent="submit">
        <q-input v-model="name" outlined label="Name" autocomplete="name" />
        <q-input
          v-model="email"
          outlined
          type="email"
          label="Email"
          autocomplete="email"
        />
        <q-input
          v-model="password"
          outlined
          type="password"
          label="Password"
          autocomplete="new-password"
        />
        <q-input
          v-model="passwordConfirmation"
          outlined
          type="password"
          label="Confirm password"
          autocomplete="new-password"
        />
        <p v-if="error" class="an-invite__error" role="alert">{{ error }}</p>
        <q-btn
          type="submit"
          color="primary"
          unelevated
          no-caps
          class="full-width"
          label="Create account"
          :loading="saving"
        />
      </q-form>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import {
  acceptInvite,
  inviteInvalidMessage,
  loadInvite
} from '@/services/family'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const name = ref('')
const email = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const saving = ref(false)
const error = ref('')
const loadError = ref('')

onMounted(async () => {
  try {
    await loadInvite(route.params.token)
  } catch (err) {
    loadError.value =
      inviteInvalidMessage(err) ||
      apiErrorMessage(
        err,
        'This invite link is expired, revoked, or already used. Ask the Admin for a new one.'
      )
  }
})

async function submit() {
  error.value = ''
  if (
    !name.value.trim() ||
    !email.value.trim() ||
    !password.value ||
    !passwordConfirmation.value
  ) {
    error.value = 'Enter your name, email, and password.'
    return
  }
  if (password.value !== passwordConfirmation.value) {
    error.value = 'The password confirmation does not match.'
    return
  }
  saving.value = true
  try {
    await ensureCsrf()
    await acceptInvite(route.params.token, {
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      passwordConfirmation: passwordConfirmation.value
    })
    await auth.fetchMe()
    await router.replace({
      name: auth.needsPrivacyNotice
        ? 'privacy'
        : auth.isAuthenticated
          ? 'timeline'
          : 'login'
    })
  } catch (err) {
    error.value =
      inviteInvalidMessage(err) ||
      apiErrorMessage(err, 'The invite could not be accepted.')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.an-invite {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: calc(24px + var(--an-safe-top)) 20px
    calc(24px + var(--an-safe-bottom));
}

.an-invite__card {
  width: min(100%, 420px);
  display: grid;
  gap: 12px;
  padding: 24px 20px;
  border-radius: 24px;
  background: var(--an-surface);
  box-shadow: var(--an-shadow);
}

.an-invite__card h1 {
  margin: 0;
  font-size: 2rem;
}

.an-invite__eyebrow {
  margin: 0;
  color: var(--an-brass);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 0.75rem;
}

.an-invite__form {
  display: grid;
  gap: 12px;
}

.an-invite__error {
  margin: 0;
  color: var(--an-terracotta);
}
</style>
