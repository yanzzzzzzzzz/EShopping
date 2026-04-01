<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <div class="d-flex align-center mb-4">
          <v-btn variant="text" icon="mdi-arrow-left" @click="$router.push('/orders')" />
          <h1 class="text-h5 font-weight-bold ml-2">Order Detail</h1>
          <v-spacer />
          <v-btn variant="text" prepend-icon="mdi-refresh" :loading="loading" @click="refresh">
            Refresh
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <ErrorAlert :message="error" @close="error = null" />

    <LoadingState v-if="loading && !order" text="Loading order..." height="300px" />

    <template v-if="order">
      <!-- Order Summary Card -->
      <v-card variant="outlined" class="mb-4">
        <v-card-title class="text-subtitle-1 font-weight-bold">Order Summary</v-card-title>
        <v-card-text>
          <v-row>
            <v-col cols="12" sm="6" md="4">
              <div class="text-caption text-medium-emphasis">Order ID</div>
              <div class="font-weight-mono text-body-2">{{ order.id }}</div>
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <div class="text-caption text-medium-emphasis">Customer</div>
              <div>{{ order.customerName }}</div>
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <div class="text-caption text-medium-emphasis">Total Amount</div>
              <div class="text-h6 font-weight-bold text-primary">{{ formatCurrency(order.totalAmount) }}</div>
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <div class="text-caption text-medium-emphasis">Order Status</div>
              <StatusBadge :status="order.status" />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <div class="text-caption text-medium-emphasis">Payment Status</div>
              <template v-if="order.payments && order.payments.length > 0">
                <StatusBadge :status="order.payments[order.payments.length - 1].status" />
              </template>
              <span v-else class="text-medium-emphasis">—</span>
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <div class="text-caption text-medium-emphasis">Created</div>
              <div class="text-body-2">{{ formatDate(order.createdAt) }}</div>
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <!-- Order Items Table -->
      <v-card variant="outlined" class="mb-4">
        <v-card-title class="text-subtitle-1 font-weight-bold">Order Items</v-card-title>
        <v-table density="comfortable">
          <thead>
            <tr>
              <th>Product ID</th>
              <th>Product Name</th>
              <th class="text-right">Quantity</th>
              <th class="text-right">Unit Price</th>
              <th class="text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in order.items" :key="item.id">
              <td class="font-weight-mono text-caption">{{ item.productId }}</td>
              <td>{{ item.productName }}</td>
              <td class="text-right">{{ item.quantity }}</td>
              <td class="text-right">{{ formatCurrency(item.unitPrice) }}</td>
              <td class="text-right font-weight-bold">{{ formatCurrency(item.subtotal) }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>

      <v-row>
        <!-- Action Panel -->
        <v-col cols="12" md="6">
          <v-card variant="outlined" class="mb-4">
            <v-card-title class="text-subtitle-1 font-weight-bold">Actions</v-card-title>
            <v-card-text>
              <template v-if="order.status === 'PENDING_PAYMENT'">
                <p class="text-body-2 mb-3">This order is ready for payment. Choose a payment outcome:</p>
                <div class="d-flex ga-3">
                  <v-btn
                    color="green"
                    prepend-icon="mdi-check-circle"
                    :loading="paymentLoading"
                    :disabled="paymentLoading"
                    @click="handlePayment('SUCCESS')"
                  >
                    Pay Success
                  </v-btn>
                  <v-btn
                    color="red"
                    prepend-icon="mdi-close-circle"
                    :loading="paymentLoading"
                    :disabled="paymentLoading"
                    @click="handlePayment('FAILED')"
                  >
                    Pay Failed
                  </v-btn>
                </div>
              </template>
              <template v-else-if="order.status === 'RESERVATION_PENDING'">
                <v-alert type="info" variant="tonal" density="compact">
                  Waiting for inventory reservation...
                </v-alert>
              </template>
              <template v-else-if="order.status === 'OUT_OF_STOCK'">
                <v-alert type="warning" variant="tonal" density="compact">
                  Inventory reservation failed. Not enough stock available.
                </v-alert>
              </template>
              <template v-else-if="order.status === 'PAID'">
                <v-alert type="success" variant="tonal" density="compact">
                  Order completed successfully. Payment received and inventory confirmed.
                </v-alert>
              </template>
              <template v-else-if="order.status === 'PAYMENT_FAILED'">
                <v-alert type="error" variant="tonal" density="compact">
                  Payment failed. Inventory has been released.
                </v-alert>
              </template>
              <template v-else>
                <p class="text-body-2 text-medium-emphasis">No actions available for current status.</p>
              </template>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Timeline -->
        <v-col cols="12" md="6">
          <TimelinePanel :status="order.status" />
        </v-col>
      </v-row>
    </template>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="3000">
      {{ snackbar.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useOrders } from '@/composables/useOrders'
import { processPayment } from '@/api/paymentApi'
import { formatDate, formatCurrency, getApiErrorMessage } from '@/utils/formatters'
import type { PaymentResult } from '@/types/payment'
import StatusBadge from '@/components/StatusBadge.vue'
import TimelinePanel from '@/components/TimelinePanel.vue'
import LoadingState from '@/components/LoadingState.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const route = useRoute()
const orderId = route.params.orderId as string
const { order, loading, error, loadOrder } = useOrders()

const paymentLoading = ref(false)
const snackbar = ref({ show: false, text: '', color: 'success' })

async function refresh() {
  await loadOrder(orderId)
}

async function handlePayment(result: PaymentResult) {
  paymentLoading.value = true
  try {
    await processPayment({ orderId, result })
    snackbar.value = {
      show: true,
      text: result === 'SUCCESS' ? 'Payment processed successfully!' : 'Payment marked as failed.',
      color: result === 'SUCCESS' ? 'success' : 'warning',
    }
    // Wait briefly for events to process, then refresh
    setTimeout(() => refresh(), 1500)
  } catch (err) {
    snackbar.value = {
      show: true,
      text: getApiErrorMessage(err),
      color: 'error',
    }
  } finally {
    paymentLoading.value = false
  }
}

onMounted(() => {
  loadOrder(orderId)
})
</script>
