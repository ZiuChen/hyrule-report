<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { RouterLink, RouterView, useRoute } from "vue-router"
import { setLocale, type AppLocale } from "./i18n.js"

const { t, locale } = useI18n()
const route = useRoute()
const isHome = computed(() => route.name === "home")
const hasReport = computed(() => typeof route.params.id === "string")

function change(e: Event): void {
  setLocale((e.target as HTMLSelectElement).value as AppLocale)
}

const langs: { id: AppLocale; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "zh-CN", label: "中文" },
  { id: "ja", label: "日本語" }
]
</script>

<template>
  <div class="flex min-h-full flex-col">
    <header class="sticky top-0 z-40 border-b border-white/6 bg-canvas/70 backdrop-blur-xl">
      <div class="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-5">
        <RouterLink to="/" class="group flex items-center gap-3">
          <svg width="28" height="28" viewBox="0 0 64 64" class="text-accent">
            <circle cx="32" cy="32" r="19" fill="none" stroke="currentColor" stroke-width="3" />
            <circle cx="32" cy="32" r="7" fill="currentColor" />
            <circle cx="32" cy="32" r="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" />
          </svg>
          <span class="font-display text-sm font-semibold tracking-[0.22em] text-ink group-hover:text-accent">{{ t("app.name") }}</span>
        </RouterLink>

        <nav v-if="hasReport" class="hidden items-center gap-1 md:flex">
          <RouterLink :to="{ name: 'report', params: { id: route.params.id } }" class="rounded-lg px-3 py-1.5 text-sm text-dim hover:bg-white/5 hover:text-ink">{{ t("nav.report") }}</RouterLink>
          <RouterLink :to="{ name: 'card', params: { id: route.params.id } }" class="rounded-lg px-3 py-1.5 text-sm text-dim hover:bg-white/5 hover:text-ink">{{ t("nav.card") }}</RouterLink>
          <RouterLink to="/compare" class="rounded-lg px-3 py-1.5 text-sm text-dim hover:bg-white/5 hover:text-ink">{{ t("nav.compare") }}</RouterLink>
        </nav>

        <div class="ml-auto flex items-center gap-3">
          <span class="hidden text-[11px] text-faint sm:block">{{ t("app.privacy") }}</span>
          <select :value="locale" class="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-dim outline-none" @change="change">
            <option v-for="l in langs" :key="l.id" :value="l.id" class="bg-canvas">{{ l.label }}</option>
          </select>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
      <RouterView />
    </main>

    <footer class="border-t border-white/6 py-6">
      <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-5 text-[11px] text-faint">
        <span>hyrule-report</span>
        <span class="opacity-40">·</span>
        <span>{{ t("app.tagline") }}</span>
        <span class="ml-auto">{{ t("app.privacy") }}</span>
      </div>
    </footer>
  </div>
</template>
