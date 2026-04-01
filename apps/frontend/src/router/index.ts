import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'Dashboard',
      component: () => import('@/pages/DashboardPage.vue'),
    },
    {
      path: '/orders',
      name: 'Orders',
      component: () => import('@/pages/OrdersPage.vue'),
    },
    {
      path: '/orders/create',
      name: 'CreateOrder',
      component: () => import('@/pages/CreateOrderPage.vue'),
    },
    {
      path: '/orders/:orderId',
      name: 'OrderDetail',
      component: () => import('@/pages/OrderDetailPage.vue'),
    },
    {
      path: '/inventory',
      name: 'Inventory',
      component: () => import('@/pages/InventoryPage.vue'),
    },
  ],
})

export default router
