<script setup lang="ts">
import { onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { buildReport } from "@hyrule-report/botw"
import { formatDuration } from "@hyrule-report/card"
import { fromDataTransfer, fromFileList, loadFolder, type PickedFile } from "@/lib/loader"
import { useReportStore } from "@/stores/report"
import { type AppLocale } from "@/i18n"
import Button from "@/components/ui/Button.vue"
import Card from "@/components/ui/Card.vue"
import Badge from "@/components/ui/Badge.vue"

const { t, locale } = useI18n()
const router = useRouter()
const store = useReportStore()

const dragging = ref(false)
const loading = ref(false)
const error = ref<string | null>(null)

onMounted(() => { void store.refresh() })

async function handle(files: PickedFile[]): Promise<void> {
  if (files.length === 0) return
  loading.value = true
  error.value = null
  try {
    const folder = await loadFolder(files)
    const report = buildReport(folder, { locale: locale.value as AppLocale })
    const id = await store.setReport(report)
    await router.push({ name: "report", params: { id } })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    error.value = msg === "NO_SAVE" ? t("home.error", { msg: "game_data.sav" }) : t("home.error", { msg })
  } finally {
    loading.value = false
  }
}

async function onDrop(e: DragEvent): Promise<void> {
  e.preventDefault()
  dragging.value = false
  const dt = e.dataTransfer
  if (!dt) return
  await handle(await fromDataTransfer(dt))
}

function onPick(e: Event): void {
  const input = e.target as HTMLInputElement
  if (input.files) void handle(fromFileList(input.files))
  input.value = ""
}

function open(id: string): void {
  void router.push({ name: "report", params: { id } })
}
</script>

<template>
  <div class="flex flex-col gap-10">
    <section class="relative overflow-hidden rounded-3xl border border-white/8 bg-white/[0.02] px-6 py-14 grain">
      <div class="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
      <div class="pointer-events-none absolute -left-20 bottom-0 h-80 w-80 rounded-full bg-sky/10 blur-3xl" />

      <div class="relative mx-auto max-w-2xl text-center">
        <Badge tone="accent" class="mb-6">BOTW · SAVE REPORT</Badge>
        <h1 class="font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          {{ t("home.hero") }}
        </h1>
        <p class="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-dim">{{ t("home.sub") }}</p>

        <label
          class="mt-10 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 transition-all"
          :class="dragging ? 'border-accent bg-accent/10' : 'border-white/15 bg-white/[0.02] hover:border-accent/50 hover:bg-white/[0.04]'"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <input type="file" class="hidden" webkitdirectory directory multiple @change="onPick" />
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" class="text-accent">
            <path d="M12 16V4m0 0L7 9m5-5 5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
          <span class="text-base font-medium text-ink">{{ loading ? t("home.loading") : t("home.drop") }}</span>
          <span class="text-xs text-faint">{{ t("home.dropHint") }}</span>
          <span class="text-[11px] text-faint/70">{{ t("home.single") }}</span>
        </label>

        <p v-if="error" class="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2 text-xs text-danger">{{ error }}</p>

        <p class="mt-6 text-[11px] tracking-wide text-faint">{{ t("home.supported") }}</p>
      </div>
    </section>

    <section>
      <div class="mb-4 flex items-baseline justify-between">
        <h2 class="font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("home.history").toUpperCase() }}</h2>
        <span class="text-[11px] text-faint">{{ t("app.privacy") }}</span>
      </div>
      <div v-if="store.history.length === 0" class="panel px-5 py-8 text-center text-sm text-faint">
        {{ t("home.noHistory") }}
      </div>
      <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="item in store.history"
          :key="item.id"
          class="panel group flex items-center justify-between p-4 text-left transition-colors hover:border-accent/30 hover:bg-accent/5"
          @click="open(item.id)"
        >
          <div>
            <div class="font-display text-lg text-ink">{{ formatDuration(item.report.playtimeSec, item.report.locale) }}</div>
            <div class="mt-1 text-[11px] text-faint">{{ item.report.source.versionLabel }} · {{ item.label }}</div>
          </div>
          <div class="flex items-center gap-3 text-xs text-dim">
            <span>{{ item.report.progress.shrines.have }} / {{ item.report.progress.shrines.total }}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="text-accent opacity-0 transition-opacity group-hover:opacity-100">
              <path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
        </button>
      </div>
    </section>
  </div>
</template>
