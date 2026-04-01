<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h5 font-weight-bold mb-4">Inventory Management</h1>
      </v-col>
    </v-row>

    <ErrorAlert :message="error" @close="error = null" />

    <!-- Seed Inventory Form -->
    <v-card variant="outlined" class="mb-6">
      <v-card-title class="text-subtitle-1 font-weight-bold">Seed Inventory</v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="handleSeed">
          <v-row dense>
            <v-col cols="12" sm="3">
              <v-text-field
                v-model="seedForm.productId"
                label="Product ID"
                :rules="[rules.required]"
                variant="outlined"
                density="compact"
                placeholder="e.g. P001"
              />
            </v-col>
            <v-col cols="12" sm="3">
              <v-text-field
                v-model="seedForm.productName"
                label="Product Name"
                :rules="[rules.required]"
                variant="outlined"
                density="compact"
                placeholder="e.g. Widget A"
              />
            </v-col>
            <v-col cols="12" sm="3">
              <v-text-field
                v-model.number="seedForm.totalQuantity"
                label="Total Quantity"
                type="number"
                :rules="[rules.required, rules.nonNegative]"
                variant="outlined"
                density="compact"
              />
            </v-col>
            <v-col cols="12" sm="3" class="d-flex align-start">
              <v-btn
                type="submit"
                color="primary"
                :loading="seedLoading"
                :disabled="seedLoading"
                prepend-icon="mdi-database-plus"
                block
              >
                Seed
              </v-btn>
            </v-col>
          </v-row>
        </v-form>
      </v-card-text>
    </v-card>

    <!-- Inventory List -->
    <v-card variant="outlined">
      <v-card-title class="d-flex align-center">
        <span class="text-subtitle-1 font-weight-bold">Current Inventory</span>
        <v-spacer />
        <v-btn variant="text" size="small" prepend-icon="mdi-refresh" :loading="loading" @click="loadInventory">
          Refresh
        </v-btn>
      </v-card-title>

      <LoadingState v-if="loading && inventories.length === 0" text="Loading inventory..." height="200px" />

      <template v-else-if="inventories.length === 0">
        <v-card-text class="text-center pa-8">
          <v-icon size="64" color="grey-lighten-1">mdi-package-variant</v-icon>
          <p class="text-h6 text-medium-emphasis mt-4">No inventory items yet</p>
          <p class="text-body-2 text-medium-emphasis">Use the form above to seed some products</p>
        </v-card-text>
      </template>

      <v-table v-else density="comfortable">
        <thead>
          <tr>
            <th>Product ID</th>
            <th>Product Name</th>
            <th class="text-right">Total Qty</th>
            <th class="text-right">Available Qty</th>
            <th>Updated At</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="inv in inventories" :key="inv.id">
            <td class="font-weight-mono text-caption">{{ inv.productId }}</td>
            <td>{{ inv.productName }}</td>
            <td class="text-right">{{ inv.totalQuantity }}</td>
            <td class="text-right">
              <v-chip
                :color="inv.availableQuantity > 0 ? 'green' : 'red'"
                size="small"
                variant="tonal"
              >
                {{ inv.availableQuantity }}
              </v-chip>
            </td>
            <td class="text-caption">{{ formatDate(inv.updatedAt) }}</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-snackbar v-model="snackbar" color="success" :timeout="3000">
      Inventory seeded successfully!
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useInventory } from '@/composables/useInventory'
import { formatDate } from '@/utils/formatters'
import LoadingState from '@/components/LoadingState.vue'
import ErrorAlert from '@/components/ErrorAlert.vue'

const { inventories, loading, error, loadInventory, seed } = useInventory()

const formRef = ref()
const seedLoading = ref(false)
const snackbar = ref(false)

const seedForm = ref({
  productId: '',
  productName: '',
  totalQuantity: 10,
})

const rules = {
  required: (v: unknown) => (v !== '' && v !== null && v !== undefined) || 'Required',
  nonNegative: (v: number) => (v >= 0) || 'Must be non-negative',
}

async function handleSeed() {
  const { valid } = await formRef.value.validate()
  if (!valid) return

  seedLoading.value = true
  const result = await seed({
    productId: seedForm.value.productId,
    productName: seedForm.value.productName,
    totalQuantity: seedForm.value.totalQuantity,
  })
  seedLoading.value = false

  if (result) {
    snackbar.value = true
    seedForm.value = { productId: '', productName: '', totalQuantity: 10 }
    formRef.value.resetValidation()
  }
}

onMounted(() => {
  loadInventory()
})
</script>
