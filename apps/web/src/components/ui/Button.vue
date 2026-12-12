<script setup lang="ts">
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/cn"

const button = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:pointer-events-none disabled:opacity-40 active:translate-y-px",
  {
    variants: {
      variant: {
        default: "bg-accent text-[#04110d] hover:bg-accent/90 shadow-[0_0_24px_-6px_rgba(127,245,212,0.7)]",
        outline: "border border-white/12 bg-white/5 text-ink hover:bg-white/10",
        ghost: "text-dim hover:text-ink hover:bg-white/5",
        danger: "border border-danger/30 text-danger hover:bg-danger/10"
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
