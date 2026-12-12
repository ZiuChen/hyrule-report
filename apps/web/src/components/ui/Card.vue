<script setup lang="ts">
import { cn } from "@/lib/cn"
const props = defineProps<{ class?: string; glow?: boolean; ornament?: boolean }>()
</script>

<template>
  <section
    :class="cn('panel p-6', props.ornament !== false && 'ornament', props.glow && 'shadow-[0_18px_60px_-40px_rgba(0,0,0,0.9)]', props.class)"
  >
    <slot />
  </section>
</template>
