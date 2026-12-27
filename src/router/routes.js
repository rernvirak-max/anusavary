const routes = [
  {
    path: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    meta: { guest: true },
    children: [
      {
        path: '',
        name: 'login',
        component: () => import('@/pages/LoginPage.vue')
      }
    ]
  },
  {
    path: '/invite/:token',
    component: () => import('@/layouts/AuthLayout.vue'),
    meta: { guest: true },
    children: [
      {
        path: '',
        name: 'invite-accept',
        component: () => import('@/pages/InviteAcceptPage.vue')
      }
    ]
  },
  {
    path: '/privacy',
    component: () => import('@/layouts/AuthLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'privacy',
        component: () => import('@/pages/PrivacyNoticePage.vue')
      }
    ]
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('@/pages/HomePage.vue')
      },
      {
        path: 'timeline',
        name: 'timeline',
        component: () => import('@/pages/TimelinePage.vue')
      },
      {
        path: 'photos/:photoId',
        name: 'photo-detail',
        component: () => import('@/pages/PhotoDetailPage.vue')
      },
      {
        path: 'albums',
        name: 'albums',
        component: () => import('@/pages/AlbumsPage.vue')
      },
      {
        path: 'albums/:albumId',
        name: 'album-detail',
        component: () => import('@/pages/AlbumDetailPage.vue')
      },
      {
        path: 'shared',
        name: 'shared',
        component: () => import('@/pages/SharedPage.vue')
      },
      {
        path: 'search',
        name: 'search',
        component: () => import('@/pages/SearchPage.vue')
      },
      {
        path: 'upload',
        name: 'upload',
        meta: { requiresUpload: true },
        component: () => import('@/pages/UploadPage.vue')
      },
      {
        path: 'trash',
        name: 'trash',
        component: () => import('@/pages/TrashPage.vue')
      },
      {
        path: 'family',
        name: 'family',
        meta: { requiresAdmin: true },
        component: () => import('@/pages/FamilyPage.vue')
      },
      {
        path: 'more',
        name: 'more',
        component: () => import('@/pages/MorePage.vue')
      }
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue')
  }
]

export default routes
