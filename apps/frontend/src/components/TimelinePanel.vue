<template>
  <v-card variant="outlined" class="pa-4">
    <v-card-title class="text-subtitle-1 font-weight-bold pb-2">Order Timeline</v-card-title>
    <v-timeline density="compact" side="end">
      <v-timeline-item
        v-for="step in steps"
        :key="step.label"
        :dot-color="dotColor(step.state)"
        :icon="dotIcon(step.state)"
        size="small"
      >
        <div class="d-flex align-center">
          <span :class="textClass(step.state)">{{ step.label }}</span>
          <v-chip v-if="step.state === 'in-progress'" color="blue" size="x-small" class="ml-2" variant="tonal">
            In Progress
          </v-chip>
        </div>
      </v-timeline-item>
    </v-timeline>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { mapTimeline, type TimelineStep } from '@/utils/timelineMapper'
import type { OrderStatus } from '@/types/order'

const props = defineProps<{
  status: OrderStatus
}>()

const steps = computed<TimelineStep[]>(() => mapTimeline(props.status))

function dotColor(state: string): string {
  switch (state) {
    case 'completed': return 'green'
    case 'in-progress': return 'blue'
    case 'failed': return 'red'
    default: return 'grey-lighten-1'
  }
}

function dotIcon(state: string): string {
  switch (state) {
    case 'completed': return 'mdi-check'
    case 'in-progress': return 'mdi-progress-clock'
    case 'failed': return 'mdi-close'
    default: return 'mdi-circle-outline'
  }
}

function textClass(state: string): string {
  switch (state) {
    case 'completed': return 'text-green'
    case 'failed': return 'text-red font-weight-bold'
    case 'in-progress': return 'text-blue font-weight-bold'
    default: return 'text-grey'
  }
}
</script>
