<template>
  <v-container>
    <v-row class="mb-6">
      <v-col cols="12">
        <h1 class="text-h4 font-weight-bold mb-2">Order Event Monitoring Platform</h1>
        <p class="text-body-1 text-medium-emphasis">
          A demo-oriented operations UI for the event-driven order processing system.
          Create orders, manage inventory, process payments, and observe the full event flow.
        </p>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="4">
        <v-card class="pa-4" variant="outlined" hover @click="$router.push('/orders/create')">
          <v-card-item>
            <template #prepend>
              <v-icon color="primary" size="40">mdi-cart-plus</v-icon>
            </template>
            <v-card-title>Create Order</v-card-title>
            <v-card-subtitle>Submit a new order and trigger the reservation flow</v-card-subtitle>
          </v-card-item>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card class="pa-4" variant="outlined" hover @click="$router.push('/orders')">
          <v-card-item>
            <template #prepend>
              <v-icon color="blue" size="40">mdi-format-list-bulleted</v-icon>
            </template>
            <v-card-title>View Orders</v-card-title>
            <v-card-subtitle>Browse all orders and check their current status</v-card-subtitle>
          </v-card-item>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card class="pa-4" variant="outlined" hover @click="$router.push('/inventory')">
          <v-card-item>
            <template #prepend>
              <v-icon color="teal" size="40">mdi-package-variant-closed</v-icon>
            </template>
            <v-card-title>Inventory Management</v-card-title>
            <v-card-subtitle>Seed and query product inventory for demo scenarios</v-card-subtitle>
          </v-card-item>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-8">
      <v-col cols="12">
        <v-card variant="outlined">
          <v-card-title class="text-subtitle-1 font-weight-bold">Demo Scenarios</v-card-title>
          <v-card-text>
            <v-list density="compact">
              <v-list-item>
                <template #prepend>
                  <v-icon color="green" size="small">mdi-check-circle</v-icon>
                </template>
                <v-list-item-title class="font-weight-medium">Happy Path</v-list-item-title>
                <v-list-item-subtitle>
                  Seed inventory → Create order → Pay Success → Order becomes PAID
                </v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template #prepend>
                  <v-icon color="deep-orange" size="small">mdi-alert-circle</v-icon>
                </template>
                <v-list-item-title class="font-weight-medium">Out of Stock</v-list-item-title>
                <v-list-item-subtitle>
                  Seed low inventory → Create order exceeding stock → Order becomes OUT_OF_STOCK
                </v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template #prepend>
                  <v-icon color="red" size="small">mdi-close-circle</v-icon>
                </template>
                <v-list-item-title class="font-weight-medium">Payment Failed Compensation</v-list-item-title>
                <v-list-item-subtitle>
                  Seed inventory → Create order → Pay Failed → Inventory released automatically
                </v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
</script>
