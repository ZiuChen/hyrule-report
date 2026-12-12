<script setup lang="ts">
import { cn } from "@/lib/cn"
const props = defineProps<{ tone?: "accent" | "gold" | "dim" | "danger"; class?: string }>()
const tones: Record<string, string> = {
  accent: "border-accent/30 text-accent bg-accent/10",
  gold: "border-gold/30 text-gold bg-gold/10",
  dim: "border-white/10 text-dim bg-white/5",
  danger: "border-danger/30 text-danger bg-danger/10"
}
</script>

<template>
  <span :class="cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide', tones[props.tone ?? 'dim'], props.class)">
    <slot />
  </span>
</template>
