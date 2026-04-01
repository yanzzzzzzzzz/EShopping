import axios from 'axios'
import type { Inventory, SeedInventoryInput } from '@/types/inventory'

const client = axios.create({ baseURL: '/api/inventory' })

export async function fetchInventoryList(): Promise<Inventory[]> {
  const { data } = await client.get<Inventory[]>('/')
  return data
}

export async function fetchInventory(productId: string): Promise<Inventory> {
  const { data } = await client.get<Inventory>(`/${encodeURIComponent(productId)}`)
  return data
}

export async function seedInventory(input: SeedInventoryInput): Promise<Inventory> {
  const { data } = await client.post<Inventory>('/seed', input)
  return data
}
