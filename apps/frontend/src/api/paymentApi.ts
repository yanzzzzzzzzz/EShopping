import axios from 'axios'
import type { ProcessPaymentInput } from '@/types/payment'

const client = axios.create({ baseURL: '/api/payments' })

export async function processPayment(input: ProcessPaymentInput) {
  const { data } = await client.post('/', input)
  return data
}
