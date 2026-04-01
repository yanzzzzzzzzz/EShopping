<template>
  <div class="d-flex justify-center align-center" :style="{ minHeight: height }">
    <v-progress-circular indeterminate color="primary" size="48" />
    <span v-if="text" class="ml-4 text-body-1 text-medium-emphasis">{{ text }}</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  text?: string
  height?: string
}>()
</script>
