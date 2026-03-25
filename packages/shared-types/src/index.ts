// Order Status
export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PAID = 'PAID',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
}

// Payment Status
export enum PaymentStatus {
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

// Payment Result (input from API)
export type PaymentResult = 'SUCCESS' | 'FAILED';

// Create Order DTO
export interface CreateOrderDto {
  customerName: string;
  items: CreateOrderItemDto[];
}

export interface CreateOrderItemDto {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

// Process Payment DTO
export interface ProcessPaymentDto {
  orderId: string;
  result: PaymentResult;
}

// API Response types
export interface OrderResponse {
  id: string;
  customerName: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItemResponse[];
}

export interface OrderItemResponse {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface PaymentResponse {
  id: string;
  orderId: string;
  status: PaymentStatus;
  processedAt: Date;
  createdAt: Date;
}
