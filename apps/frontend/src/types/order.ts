export type OrderStatus =
  | 'RESERVATION_PENDING'
  | 'PENDING_PAYMENT'
  | 'OUT_OF_STOCK'
  | 'PAID'
  | 'PAYMENT_FAILED'
  | 'CANCELLED'

export type PaymentStatus = 'COMPLETED' | 'FAILED'

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  productName: string
  quantity: number
  unitPrice: string | number
  subtotal: string | number
}

export interface Payment {
  id: string
  orderId: string
  status: PaymentStatus
  processedAt: string
  createdAt: string
}

export interface Order {
  id: string
  customerName: string
  totalAmount: string | number
  status: OrderStatus
  createdAt: string
  updatedAt: string
  items: OrderItem[]
  payments: Payment[]
}

export interface CreateOrderInput {
  customerName: string
  items: {
    productId: string
    productName: string
    quantity: number
    unitPrice: number
  }[]
}
