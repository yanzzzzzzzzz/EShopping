<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <div class="d-flex align-center mb-4">
          <h1 class="text-h5 font-weight-bold">Orders</h1>
          <v-spacer />
          <v-btn color="primary" prepend-icon="mdi-plus" @click="$router.push('/orders/create')">
            Create Order
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <ErrorAlert :message="error" @close="error = null" />

    <LoadingState v-if="loading" text="Loading orders..." height="300px" />

    <template v-else-if="orders.length === 0">
      <v-card variant="outlined" class="pa-8 text-center">
        <v-icon size="64" color="grey-lighten-1">mdi-package-variant</v-icon>
        <p class="text-h6 text-medium-emphasis mt-4">No orders yet</p>
        <v-btn color="primary" class="mt-4" @click="$router.push('/orders/create')">
          Create Your First Order
        </v-btn>
      </v-card>
    </template>

    <template v-else>
      <v-card variant="outlined">
        <v-table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Status</th>
              <th>Created</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id">
              <td class="text-caption font-weight-mono">{{ order.id.slice(0, 8) }}...</td>
              <td>{{ order.customerName }}</td>
              <td>{{ formatCurrency(order.totalAmount) }}</td>
              <td><StatusBadge :status="order.status" /></td>
              <td class="text-caption">{{ formatDate(order.createdAt) }}</td>
              <td class="text-caption">{{ formatDate(order.updatedAt) }}</td>
              <td>
                <v-btn size="small" variant="text" color="primary" @click="$router.push(`/orders/${order.id}`)">
                  Detail
                </v-btn>
              </td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>
  </v-container>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useOrders } from '@/composables/useOrders'
import { formatDate, formatCurrency } from '@/utils/formatters'
import StatusBadge from '@/components/StatusBadge.vue'
import LoadingState from '@/components/LoadingState.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const { orders, loading, error, loadOrders } = useOrders()

onMounted(() => {
  loadOrders()
})
</script>
