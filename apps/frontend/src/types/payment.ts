export type PaymentResult = 'SUCCESS' | 'FAILED'

export interface ProcessPaymentInput {
  orderId: string
  result: PaymentResult
}
