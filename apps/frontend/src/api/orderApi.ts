import axios from 'axios'
import type { Order, CreateOrderInput } from '@/types/order'

const client = axios.create({ baseURL: '/api/orders' })

export async function fetchOrders(): Promise<Order[]> {
  const { data } = await client.get<Order[]>('/')
  return data
}

export async function fetchOrder(orderId: string): Promise<Order> {
  const { data } = await client.get<Order>(`/${encodeURIComponent(orderId)}`)
  return data
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const { data } = await client.post<Order>('/', input)
  return data
}
