<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <div class="d-flex align-center mb-4">
          <h1 class="text-h5 font-weight-bold">Create Order</h1>
          <v-spacer />
          <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="$router.push('/orders')">
            Back to Orders
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <ErrorAlert :message="error" @close="error = null" />

    <v-form ref="formRef" @submit.prevent="handleSubmit">
      <v-card variant="outlined" class="mb-4">
        <v-card-title class="text-subtitle-1 font-weight-bold">Customer Info</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="customerName"
            label="Customer Name"
            :rules="[rules.required]"
            variant="outlined"
            density="comfortable"
          />
        </v-card-text>
      </v-card>

      <v-card variant="outlined" class="mb-4">
        <v-card-title class="d-flex align-center">
          <span class="text-subtitle-1 font-weight-bold">Order Items</span>
          <v-spacer />
          <v-btn size="small" variant="tonal" color="primary" prepend-icon="mdi-plus" @click="addItem">
            Add Item
          </v-btn>
        </v-card-title>
        <v-card-text>
          <div v-for="(item, index) in items" :key="index" class="mb-4">
            <v-row dense>
              <v-col cols="12" sm="3">
                <v-text-field
                  v-model="item.productId"
                  label="Product ID"
                  :rules="[rules.required]"
                  variant="outlined"
                  density="compact"
                />
              </v-col>
              <v-col cols="12" sm="3">
                <v-text-field
                  v-model="item.productName"
                  label="Product Name"
                  :rules="[rules.required]"
                  variant="outlined"
                  density="compact"
                />
              </v-col>
              <v-col cols="6" sm="2">
                <v-text-field
                  v-model.number="item.quantity"
                  label="Quantity"
                  type="number"
                  :rules="[rules.required, rules.positiveInt]"
                  variant="outlined"
                  density="compact"
                />
              </v-col>
              <v-col cols="6" sm="2">
                <v-text-field
                  v-model.number="item.unitPrice"
                  label="Unit Price"
                  type="number"
                  :rules="[rules.required, rules.positive]"
                  variant="outlined"
                  density="compact"
                />
              </v-col>
              <v-col cols="6" sm="1" class="d-flex align-center">
                <span class="text-body-2 text-medium-emphasis">
                  {{ formatCurrency((item.quantity || 0) * (item.unitPrice || 0)) }}
                </span>
              </v-col>
              <v-col cols="6" sm="1" class="d-flex align-center">
                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  color="red"
                  :disabled="items.length <= 1"
                  @click="removeItem(index)"
                />
              </v-col>
            </v-row>
            <v-divider v-if="index < items.length - 1" class="mb-2" />
          </div>
        </v-card-text>
      </v-card>

      <v-card variant="outlined" class="mb-4">
        <v-card-text class="d-flex justify-space-between align-center">
          <span class="text-h6 font-weight-bold">Total Amount</span>
          <span class="text-h6 font-weight-bold text-primary">{{ formatCurrency(totalAmount) }}</span>
        </v-card-text>
      </v-card>

      <div class="d-flex justify-end">
        <v-btn
          type="submit"
          color="primary"
          size="large"
          :loading="loading"
          :disabled="loading"
          prepend-icon="mdi-check"
        >
          Create Order
        </v-btn>
      </div>
    </v-form>

    <v-snackbar v-model="successSnackbar" color="success" :timeout="3000">
      Order created successfully!
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useOrders } from '@/composables/useOrders'
import { formatCurrency } from '@/utils/formatters'
import ErrorAlert from '@/components/ErrorAlert.vue'

const router = useRouter()
const { loading, error, submitOrder } = useOrders()

const formRef = ref()
const successSnackbar = ref(false)

const customerName = ref('')
const items = ref([
  { productId: '', productName: '', quantity: 1, unitPrice: 0 },
])

const rules = {
  required: (v: unknown) => (v !== '' && v !== null && v !== undefined) || 'Required',
  positive: (v: number) => (v > 0) || 'Must be greater than 0',
  positiveInt: (v: number) => (Number.isInteger(v) && v > 0) || 'Must be a positive integer',
}

const totalAmount = computed(() =>
  items.value.reduce((sum, item) => sum + (item.quantity || 0) * (item.unitPrice || 0), 0)
)

function addItem() {
  items.value.push({ productId: '', productName: '', quantity: 1, unitPrice: 0 })
}

function removeItem(index: number) {
  items.value.splice(index, 1)
}

async function handleSubmit() {
  const { valid } = await formRef.value.validate()
  if (!valid) return

  const order = await submitOrder({
    customerName: customerName.value,
    items: items.value.map(i => ({
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    })),
  })

  if (order) {
    successSnackbar.value = true
    setTimeout(() => {
      router.push(`/orders/${order.id}`)
    }, 1000)
  }
}
</script>
