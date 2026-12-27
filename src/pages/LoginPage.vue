<template>
  <q-page class="an-login">
    <div class="an-login__glow" aria-hidden="true" />

    <div class="an-login__card an-animate-in">
      <img
        class="an-login__logo"
        src="/icons/apple-icon-180x180.png?v=2"
        width="72"
        height="72"
        alt=""
      />
      <p class="an-login__eyebrow">Private family archive</p>
      <h1 class="an-display">Anusavary</h1>
      <p class="an-muted an-login__lede">
        A quieter place for the family’s photos. Sign in with the account the
        Admin invited you to use.
      </p>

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
      typeof route.query.redirect === 'string' ? route.query.redirect : '/'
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
  place-items: center;
  padding: calc(28px + var(--an-safe-top)) 22px
    calc(28px + var(--an-safe-bottom));
  overflow: hidden;
}

.an-login__glow {
  position: absolute;
  inset: -20% -10% auto;
  height: 70%;
  background:
    radial-gradient(
      circle at 20% 40%,
      rgba(140, 190, 255, 0.45),
      transparent 42%
    ),
    radial-gradient(
      circle at 78% 30%,
      rgba(255, 180, 140, 0.4),
      transparent 40%
    ),
    radial-gradient(
      circle at 55% 80%,
      rgba(170, 230, 200, 0.35),
      transparent 45%
    );
  filter: blur(8px);
  pointer-events: none;
}

.an-login__card {
  position: relative;
  width: min(100%, 440px);
  padding: 28px 24px 24px;
  border-radius: 32px;
  background: var(--an-glass-strong);
  box-shadow: var(--an-shadow);
  backdrop-filter: var(--an-blur);
  text-align: center;
}

.an-login__logo {
  display: block;
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 20px;
  object-fit: cover;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.16);
}

.an-login__eyebrow {
  margin: 0;
  color: var(--an-muted);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-size: 0.72rem;
}

.an-login__card h1 {
  margin: 8px 0 10px;
  font-size: clamp(2.4rem, 8vw, 3.2rem);
  line-height: 1;
}

.an-login__lede,
.an-login__note {
  margin: 0 auto;
  max-width: 28rem;
  line-height: 1.5;
}

.an-login__form {
  display: grid;
  gap: 12px;
  margin: 22px 0 16px;
  text-align: left;
}

.an-login__submit {
  min-height: 48px;
  border-radius: 999px !important;
}

.an-login__error {
  margin: 0;
  color: var(--an-red);
}

.an-login__theme {
  position: absolute;
  top: calc(12px + var(--an-safe-top));
  right: 12px;
}
</style>
