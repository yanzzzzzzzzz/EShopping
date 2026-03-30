// Order Status
export enum OrderStatus {
  RESERVATION_PENDING = 'RESERVATION_PENDING',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  PAID = 'PAID',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  CANCELLED = 'CANCELLED',
}

// Payment Status
export enum PaymentStatus {
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

// Reservation Status
export enum ReservationStatus {
  RESERVED = 'RESERVED',
  CONFIRMED = 'CONFIRMED',
  RELEASED = 'RELEASED',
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

// Seed Inventory DTO
export interface SeedInventoryDto {
  productId: string;
  productName: string;
  totalQuantity: number;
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

export interface InventoryResponse {
  id: string;
  productId: string;
  productName: string;
  totalQuantity: number;
  availableQuantity: number;
  createdAt: Date;
  updatedAt: Date;
}
