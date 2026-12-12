<script setup lang="ts">
import { cn } from "@/lib/cn"
const props = defineProps<{ tone?: "accent" | "gold" | "dim" | "danger"; class?: string }>()
const tones: Record<string, string> = {
  accent: "border-accent/40 text-accent bg-accent/8",
  gold: "border-gold/40 text-gold bg-gold/8",
  dim: "border-line text-dim bg-transparent",
  danger: "border-danger/40 text-danger bg-danger/8"
}
</script>

<template>
  <span :class="cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] tracking-wide', tones[props.tone ?? 'dim'], props.class)">
    <slot />
  </span>
</template>
