<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { RouterLink, RouterView, useRoute } from "vue-router"
import { setLocale, type AppLocale } from "./i18n.js"
import { useTheme, type ThemeMode } from "./lib/theme.js"

const { t, locale } = useI18n()
const route = useRoute()
const isHome = computed(() => route.name === "home")
const hasReport = computed(() => typeof route.params.id === "string")
const { mode, setTheme } = useTheme()

function changeLocale(e: Event): void {
  setLocale((e.target as HTMLSelectElement).value as AppLocale)
}

const langs: { id: AppLocale; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "zh-CN", label: "中文" },
  { id: "ja", label: "日本語" }
]

const themes: { id: ThemeMode; label: string }[] = [
  { id: "system", label: "auto" },
  { id: "light", label: "light" },
  { id: "dark", label: "dark" }
]
</script>

<template>
  <div class="relative z-10 flex min-h-full flex-col">
    <header class="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div class="mx-auto flex h-[68px] w-full max-w-6xl items-center gap-7 px-5">
        <RouterLink to="/" class="group flex items-center gap-3">
          <svg width="30" height="30" viewBox="0 0 48 48" class="text-gold">
            <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="1" opacity="0.5" />
            <circle cx="24" cy="24" r="16.5" fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.35" stroke-dasharray="2 3" />
            <path d="M24 10.5 31.2 23H16.8Z" fill="currentColor" opacity="0.9" />
            <path d="M17 24.5 24.2 37H9.8Z" fill="currentColor" opacity="0.65" />
            <path d="M31 24.5 38.2 37H23.8Z" fill="currentColor" opacity="0.65" />
          </svg>
          <span class="serif text-[17px] tracking-[0.12em] text-ink transition-colors group-hover:text-gold">Hyrule Report</span>
        </RouterLink>

        <nav v-if="hasReport" class="hidden items-center gap-5 md:flex">
          <RouterLink :to="{ name: 'report', params: { id: route.params.id } }" class="serif text-[13px] tracking-[0.14em] text-dim transition-colors hover:text-gold">{{ t("nav.report") }}</RouterLink>
          <RouterLink :to="{ name: 'card', params: { id: route.params.id } }" class="serif text-[13px] tracking-[0.14em] text-dim transition-colors hover:text-gold">{{ t("nav.card") }}</RouterLink>
          <RouterLink to="/compare" class="serif text-[13px] tracking-[0.14em] text-dim transition-colors hover:text-gold">{{ t("nav.compare") }}</RouterLink>
        </nav>

        <div class="ml-auto flex items-center gap-3">
          <span class="hidden max-w-[220px] truncate text-[10.5px] leading-tight text-faint lg:block">{{ t("app.privacy") }}</span>

          <div class="flex items-center gap-0.5 rounded-full border border-line p-0.5">
            <button
              v-for="th in themes"
              :key="th.id"
              class="flex h-6 w-7 items-center justify-center rounded-full transition-colors"
              :class="mode === th.id ? 'bg-gold/20 text-gold' : 'text-faint hover:text-ink'"
              :title="th.id"
              @click="setTheme(th.id)"
            >
              <svg v-if="th.id === 'dark'" width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
              </svg>
              <svg v-else-if="th.id === 'light'" width="13" height="13" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.6" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.6" />
                <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" />
              </svg>
            </button>
          </div>

          <select
            :value="locale"
            class="serif rounded-full border border-line bg-transparent px-2.5 py-1 text-[11px] tracking-wide text-dim outline-none hover:text-ink"
            @change="changeLocale"
          >
            <option v-for="l in langs" :key="l.id" :value="l.id">{{ l.label }}</option>
          </select>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <RouterView />
    </main>

    <footer class="border-t border-line py-7">
      <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-5 text-[10.5px] text-faint">
        <span class="serif tracking-[0.14em]">Hyrule Report</span>
        <span class="opacity-40">✦</span>
        <span>{{ t("app.tagline") }}</span>
        <span class="ml-auto">{{ t("app.privacy") }}</span>
      </div>
    </footer>
  </div>
</template>
