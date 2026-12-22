<template>
  <q-page class="an-login">
    <div class="an-login__pattern" aria-hidden="true">
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern
            id="an-weave"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 24 H48 M24 0 V48"
              stroke="currentColor"
              stroke-width="0.6"
              opacity="0.35"
            />
            <circle
              cx="24"
              cy="24"
              r="2.2"
              fill="currentColor"
              opacity="0.28"
            />
          </pattern>
        </defs>
        <rect width="400" height="400" fill="url(#an-weave)" />
      </svg>
    </div>

    <div class="an-login__hero">
      <img
        class="an-login__logo"
        src="/icons/apple-icon-180x180.png?v=2"
        width="72"
        height="72"
        alt=""
      />
      <p class="an-login__eyebrow">Private family archive</p>
      <h1 class="an-display">Anusavary</h1>
      <p class="an-muted">
        A quiet place for the family’s photos. Sign in with the account the
        Admin invited you to use.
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
        class="full-width an-login__submit"
        label="Sign in"
        :loading="auth.loading"
      />
    </q-form>

    <p class="an-muted an-login__note">
      There is no public sign-up. Ask the family Admin for an invite if you need
      an account.
    </p>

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
import { useUploadStore } from '@/stores/uploads'

const auth = useAuthStore()
const uploads = useUploadStore()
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
    uploads.resumeAfterSignIn()
    await router.replace(auth.needsPrivacyNotice ? '/privacy' : redirect)
  } catch (err) {
    error.value = err.message
  }
}
</script>

<style scoped>
.an-login {
  position: relative;
  min-height: 100vh;
  display: grid;
  align-content: center;
  gap: 18px;
  padding: calc(28px + var(--an-safe-top)) 22px
    calc(28px + var(--an-safe-bottom));
  overflow: hidden;
}

.an-login__pattern {
  position: absolute;
  inset: 0;
  color: var(--an-brass);
  opacity: 0.55;
  pointer-events: none;
}

.an-login__pattern svg {
  width: 100%;
  height: 100%;
}

.an-login__hero,
.an-login__form,
.an-login__note {
  position: relative;
  width: min(100%, 420px);
  margin: 0 auto;
}

.an-login__hero {
  text-align: center;
}

.an-login__logo {
  display: block;
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 16px;
  object-fit: cover;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18);
}

.an-login__hero h1 {
  margin: 6px 0 8px;
  font-size: clamp(2.6rem, 8vw, 3.6rem);
}

.an-login__eyebrow {
  margin: 0;
  color: var(--an-brass);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-size: 0.75rem;
}

.an-login__form {
  display: grid;
  gap: 12px;
  padding: 18px;
  border-radius: 24px;
  background: color-mix(in srgb, var(--an-surface) 88%, transparent);
  box-shadow: var(--an-shadow);
  backdrop-filter: blur(16px);
}

.an-login__submit {
  min-height: 48px;
  border-radius: 14px;
}

.an-login__error {
  margin: 0;
  color: var(--an-terracotta);
}

.an-login__note {
  line-height: 1.5;
}

.an-login__theme {
  position: absolute;
  top: calc(12px + var(--an-safe-top));
  right: 12px;
}
</style>
