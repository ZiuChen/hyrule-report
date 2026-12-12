<script setup lang="ts">
import { cn } from "@/lib/cn"
const props = defineProps<{ class?: string; glow?: boolean }>()
</script>

<template>
  <section :class="cn('panel relative overflow-hidden p-5', props.glow && 'shadow-[0_0_60px_-30px_rgba(127,245,212,0.6)]', props.class)">
    <slot />
  </section>
</template>
