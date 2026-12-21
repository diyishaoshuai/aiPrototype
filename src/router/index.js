import { createRouter, createWebHistory } from 'vue-router'
import { legacyYunjingLocation } from '@/utils/yunjingLink'
import { officialOrigin } from '@/utils/portfolio'

const routes = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue')
  },
  {
    path: '/prototype/:id',
    name: 'PrototypeForm',
    redirect: to => ({ name: 'Preview', params: to.params, query: { ...to.query, shared: 'true' } })
  },
  {
    path: '/workspace/:id(yunjing-banner)',
    name: 'YunjingWorkspace',
    component: () => import('@/views/Preview.vue')
  },
  {
    path: '/preview/:id',
    name: 'Preview',
    component: () => import('@/views/Preview.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(to => {
  if (location.origin !== officialOrigin) return
  const destination = legacyYunjingLocation(to)
  if (destination) {
    location.replace(destination)
    return false
  }
})

export default router
