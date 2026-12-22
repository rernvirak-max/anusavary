<template>
  <q-page class="an-privacy">
    <div class="an-privacy__card">
      <p class="an-privacy__eyebrow">First sign-in</p>
      <h1 class="an-display">Privacy notice</h1>
      <p>
        Anusavary is a private family archive. Photos stay inside this archive
        unless you share them with specific people or with the family.
      </p>
      <p>
        The Admin can see and moderate all photos, including private ones. That
        is how the family keeps the archive safe.
      </p>
      <p class="an-muted">
        You need to accept this notice before you can open the library.
      </p>
      <p v-if="error" class="an-privacy__error" role="alert">{{ error }}</p>
      <q-btn
        color="primary"
        unelevated
        no-caps
        class="full-width"
        label="Accept and continue"
        :loading="saving"
        @click="accept"
      />
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiErrorMessage, ensureCsrf } from '@/services/api'
import { acceptPrivacyNotice } from '@/services/family'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const saving = ref(false)
const error = ref('')

async function accept() {
  saving.value = true
  error.value = ''
  try {
    await ensureCsrf()
    await acceptPrivacyNotice()
    await auth.fetchMe()
    if (auth.user) {
      auth.user = {
        ...auth.user,
        privacy_notice_accepted_at:
          auth.user.privacy_notice_accepted_at || new Date().toISOString(),
        privacy_notice_required: false
      }
    }
    await router.replace({ name: 'timeline' })
  } catch (err) {
    error.value = apiErrorMessage(
      err,
      'The privacy notice could not be saved. Try again.'
    )
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.an-privacy {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: calc(24px + var(--an-safe-top)) 20px
    calc(24px + var(--an-safe-bottom));
}

.an-privacy__card {
  width: min(100%, 480px);
  display: grid;
  gap: 12px;
  padding: 24px 20px;
  border-radius: 24px;
  background: var(--an-surface);
  box-shadow: var(--an-shadow);
}

.an-privacy__card h1 {
  margin: 0;
  font-size: 2rem;
}

.an-privacy__card p {
  margin: 0;
  line-height: 1.5;
}

.an-privacy__eyebrow {
  color: var(--an-brass);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 0.75rem;
}

.an-privacy__error {
  color: var(--an-terracotta);
}
</style>
