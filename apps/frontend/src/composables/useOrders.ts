import { ref } from 'vue'
import type { Order, CreateOrderInput } from '@/types/order'
import { fetchOrders, fetchOrder, createOrder } from '@/api/orderApi'
import { getApiErrorMessage } from '@/utils/formatters'

export function useOrders() {
  const orders = ref<Order[]>([])
  const order = ref<Order | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function loadOrders() {
    loading.value = true
    error.value = null
    try {
      orders.value = await fetchOrders()
    } catch (err) {
      error.value = getApiErrorMessage(err)
    } finally {
      loading.value = false
    }
  }

  async function loadOrder(orderId: string) {
    loading.value = true
    error.value = null
    try {
      order.value = await fetchOrder(orderId)
    } catch (err) {
      error.value = getApiErrorMessage(err)
    } finally {
      loading.value = false
    }
  }

  async function submitOrder(input: CreateOrderInput): Promise<Order | null> {
    loading.value = true
    error.value = null
    try {
      const created = await createOrder(input)
      return created
    } catch (err) {
      error.value = getApiErrorMessage(err)
      return null
    } finally {
      loading.value = false
    }
  }

  return { orders, order, loading, error, loadOrders, loadOrder, submitOrder }
}
