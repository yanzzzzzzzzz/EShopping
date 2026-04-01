import type { OrderStatus } from '@/types/order'

export type StepState = 'completed' | 'in-progress' | 'failed' | 'pending'

export interface TimelineStep {
  label: string
  state: StepState
}

export function mapTimeline(status: OrderStatus): TimelineStep[] {
  switch (status) {
    case 'RESERVATION_PENDING':
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Reservation Pending', state: 'in-progress' },
        { label: 'Inventory Reserved', state: 'pending' },
        { label: 'Payment Completed', state: 'pending' },
        { label: 'Inventory Confirmed', state: 'pending' },
      ]

    case 'PENDING_PAYMENT':
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Reservation Pending', state: 'completed' },
        { label: 'Inventory Reserved', state: 'completed' },
        { label: 'Payment Completed', state: 'pending' },
        { label: 'Inventory Confirmed', state: 'pending' },
      ]

    case 'OUT_OF_STOCK':
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Reservation Pending', state: 'completed' },
        { label: 'Inventory Reserve Failed', state: 'failed' },
      ]

    case 'PAID':
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Reservation Pending', state: 'completed' },
        { label: 'Inventory Reserved', state: 'completed' },
        { label: 'Payment Completed', state: 'completed' },
        { label: 'Inventory Confirmed', state: 'completed' },
      ]

    case 'PAYMENT_FAILED':
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Reservation Pending', state: 'completed' },
        { label: 'Inventory Reserved', state: 'completed' },
        { label: 'Payment Failed', state: 'failed' },
        { label: 'Inventory Released', state: 'completed' },
      ]

    case 'CANCELLED':
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Cancelled', state: 'failed' },
      ]

    default:
      return [
        { label: 'Order Created', state: 'completed' },
        { label: 'Unknown Status', state: 'pending' },
      ]
  }
}
