<template>
  <v-app>
    <v-app-bar color="primary" density="compact">
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-app-bar-title>
        <router-link to="/" class="text-white text-decoration-none">
          EShopping Monitor
        </router-link>
      </v-app-bar-title>
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" temporary>
      <v-list nav density="compact">
        <v-list-item
          prepend-icon="mdi-view-dashboard"
          title="Dashboard"
          to="/"
          exact
        />
        <v-list-item
          prepend-icon="mdi-cart-plus"
          title="Create Order"
          to="/orders/create"
        />
        <v-list-item
          prepend-icon="mdi-format-list-bulleted"
          title="Orders"
          to="/orders"
        />
        <v-list-item
          prepend-icon="mdi-package-variant-closed"
          title="Inventory"
          to="/inventory"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const drawer = ref(false)
</script>
