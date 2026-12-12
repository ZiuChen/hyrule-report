<script setup lang="ts">
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/cn"

const button = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-gold/50 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "bg-gold text-[#1a1409] hover:bg-gold-soft shadow-[0_10px_30px_-18px_rgba(216,178,106,0.9)]",
        outline: "border border-line-strong bg-transparent text-ink hover:bg-gold/10",
        ghost: "text-dim hover:text-ink hover:bg-ink/5",
        danger: "border border-danger/40 text-danger hover:bg-danger/10"
      },
      size: { sm: "h-8 px-3 text-xs", md: "h-10 px-4", lg: "h-12 px-6 text-base" }
    },
    defaultVariants: { variant: "default", size: "md" }
  }
)

type Props = { variant?: VariantProps<typeof button>["variant"]; size?: VariantProps<typeof button>["size"]; class?: string }
const props = defineProps<Props>()
</script>

<template>
  <button :class="cn(button({ variant: props.variant, size: props.size }), props.class)">
    <slot />
  </button>
</template>
