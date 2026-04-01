export interface Inventory {
  id: string
  productId: string
  productName: string
  totalQuantity: number
  availableQuantity: number
  createdAt: string
  updatedAt: string
}

export interface SeedInventoryInput {
  productId: string
  productName: string
  totalQuantity: number
}
