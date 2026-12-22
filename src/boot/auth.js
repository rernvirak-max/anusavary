import { defineBoot } from '#q-app'
import { useAuthStore } from '@/stores/auth'

export default defineBoot(async ({ router }) => {
  const auth = useAuthStore()
  await auth.fetchMe()

  router.beforeEach(async to => {
    if (!auth.ready) {
      await auth.fetchMe()
    }

    if (to.meta.guest) {
      if (auth.isAuthenticated && to.name !== 'invite-accept') {
        return { name: auth.needsPrivacyNotice ? 'privacy' : 'timeline' }
      }
      return true
    }

    if (to.meta.requiresAuth && !auth.isAuthenticated) {
      return {
        name: 'login',
        query: { redirect: to.fullPath }
      }
    }

    if (auth.needsPrivacyNotice && to.name !== 'privacy') {
      return { name: 'privacy' }
    }

    if (!auth.needsPrivacyNotice && to.name === 'privacy') {
      return { name: 'timeline' }
    }

    if (to.meta.requiresAdmin && !auth.isAdmin) {
      return { name: 'timeline' }
    }

    if (to.meta.requiresUpload && !auth.canUpload) {
      return { name: 'timeline' }
    }

    return true
  })
})
