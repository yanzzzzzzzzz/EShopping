<template>
  <v-alert v-if="message" type="error" variant="tonal" closable class="mb-4" @click:close="$emit('close')">
    {{ message }}
  </v-alert>
</template>

<script setup lang="ts">
defineProps<{
  message: string | null
}>()

defineEmits<{
  close: []
}>()
</script>
