<template>
  <v-chip :color="color" :variant="variant" size="small" label>
    {{ label }}
  </v-chip>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: string
  variant?: 'flat' | 'outlined' | 'elevated' | 'tonal'
}>()

const statusConfig: Record<string, { color: string; label: string }> = {
  RESERVATION_PENDING: { color: 'blue-grey', label: 'Reservation Pending' },
  PENDING_PAYMENT: { color: 'orange', label: 'Pending Payment' },
  PAID: { color: 'green', label: 'Paid' },
  PAYMENT_FAILED: { color: 'red', label: 'Payment Failed' },
  OUT_OF_STOCK: { color: 'deep-orange', label: 'Out of Stock' },
  CANCELLED: { color: 'grey', label: 'Cancelled' },
  RESERVED: { color: 'blue', label: 'Reserved' },
  CONFIRMED: { color: 'teal', label: 'Confirmed' },
  RELEASED: { color: 'amber', label: 'Released' },
  COMPLETED: { color: 'green', label: 'Completed' },
  FAILED: { color: 'red', label: 'Failed' },
}

const config = computed(() => statusConfig[props.status] || { color: 'grey', label: props.status })
const color = computed(() => config.value.color)
const label = computed(() => config.value.label)
const variant = computed(() => props.variant || 'flat')
</script>
