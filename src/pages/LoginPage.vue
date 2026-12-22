<template>
  <q-page class="an-login">
    <div class="an-login__card an-surface">
      <div class="an-login__top">
        <p class="an-login__eyebrow">Private family archive</p>
        <h1 class="an-display">Anusavary</h1>
        <p class="an-muted">
          Sign in to keep and find the family’s photos. Accounts are created by
          invite only.
        </p>
      </div>

      <q-form class="an-login__form" @submit.prevent="onSubmit">
        <q-input
          v-model="email"
          type="email"
          label="Email"
          autocomplete="username"
          outlined
          :disable="auth.loading"
        />
        <q-input
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          label="Password"
          autocomplete="current-password"
          outlined
          :disable="auth.loading"
        >
          <template #append>
            <q-btn
              flat
              round
              dense
              :icon="showPassword ? 'visibility_off' : 'visibility'"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              @click="showPassword = !showPassword"
            />
          </template>
        </q-input>

        <p v-if="error" class="an-login__error" role="alert">{{ error }}</p>

        <q-btn
          type="submit"
          color="primary"
          unelevated
          no-caps
          class="full-width"
          label="Sign in"
          :loading="auth.loading"
        />
      </q-form>

      <p class="an-muted an-login__note">
        There is no public sign-up. Ask the family Admin for an invite if you
        need an account.
      </p>
    </div>
    <div class="an-login__theme">
      <ThemeToggle />
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')

async function onSubmit() {
  error.value = ''
  if (!email.value || !password.value) {
    error.value = 'Enter the email and password for your family account.'
    return
  }

  try {
    await auth.login(email.value, password.value)
    const redirect =
      typeof route.query.redirect === 'string'
        ? route.query.redirect
        : '/timeline'
    await router.replace(redirect)
  } catch (err) {
    error.value = err.message
  }
}
</script>

<style scoped>
.an-login {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--an-space-5) var(--an-space-4);
}

.an-login__card {
  width: min(100%, 420px);
  padding: var(--an-space-6) var(--an-space-5);
}

.an-login__top h1 {
  margin: var(--an-space-2) 0;
  font-size: 2.4rem;
}

.an-login__eyebrow {
  margin: 0;
  color: var(--an-brass);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 0.78rem;
}

.an-login__form {
  display: grid;
  gap: var(--an-space-3);
  margin-top: var(--an-space-5);
}

.an-login__error {
  margin: 0;
  color: var(--an-terracotta);
}

.an-login__note {
  margin: var(--an-space-4) 0 0;
  line-height: 1.5;
}

.an-login__theme {
  position: absolute;
  top: var(--an-space-4);
  right: var(--an-space-4);
}
</style>
