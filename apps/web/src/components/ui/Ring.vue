<script setup lang="ts">
import { computed } from "vue"
const props = defineProps<{ pct: number; size?: number; stroke?: number; color?: string }>()
const size = computed(() => props.size ?? 84)
const stroke = computed(() => props.stroke ?? 6)
const r = computed(() => (size.value - stroke.value) / 2)
const c = computed(() => 2 * Math.PI * r.value)
const dash = computed(() => c.value * Math.max(0, Math.min(1, props.pct)))
</script>

<template>
  <svg :width="size" :height="size" :viewBox="'0 0 ' + size + ' ' + size" class="-rotate-90">
    <circle :cx="size / 2" :cy="size / 2" :r="r" fill="none" stroke="var(--color-line-strong)" stroke-width="1" stroke-dasharray="1 4" />
    <circle :cx="size / 2" :cy="size / 2" :r="r" fill="none" :stroke="color ?? 'var(--color-gold)'" :stroke-width="stroke" stroke-linecap="round" :stroke-dasharray="dash + ' ' + c" />
  </svg>
</template>
