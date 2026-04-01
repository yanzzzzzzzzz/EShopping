import { ref } from 'vue'
import type { Inventory, SeedInventoryInput } from '@/types/inventory'
import { fetchInventoryList, seedInventory } from '@/api/inventoryApi'
import { getApiErrorMessage } from '@/utils/formatters'

export function useInventory() {
  const inventories = ref<Inventory[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function loadInventory() {
    loading.value = true
    error.value = null
    try {
      inventories.value = await fetchInventoryList()
    } catch (err) {
      error.value = getApiErrorMessage(err)
    } finally {
      loading.value = false
    }
  }

  async function seed(input: SeedInventoryInput): Promise<Inventory | null> {
    loading.value = true
    error.value = null
    try {
      const created = await seedInventory(input)
      await loadInventory()
      return created
    } catch (err) {
      error.value = getApiErrorMessage(err)
      return null
    } finally {
      loading.value = false
    }
  }

  return { inventories, loading, error, loadInventory, seed }
}
