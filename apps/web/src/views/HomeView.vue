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
  <div class="flex flex-col gap-14">
    <section class="relative overflow-hidden px-4 pt-10 pb-6">
      <!-- compass ornament -->
      <svg class="pointer-events-none absolute left-1/2 top-[-170px] -translate-x-1/2 opacity-[0.10]" width="620" height="620" viewBox="0 0 620 620" fill="none">
        <circle cx="310" cy="310" r="250" stroke="var(--color-gold)" stroke-width="1" />
        <circle cx="310" cy="310" r="190" stroke="var(--color-gold)" stroke-width="1" stroke-dasharray="2 6" />
        <g stroke="var(--color-gold)" stroke-width="1">
          <path v-for="i in 60" :key="i" :d="'M310 60 L310 ' + (i % 5 === 0 ? 84 : 72)" :transform="'rotate(' + i * 6 + ' 310 310)'" />
        </g>
      </svg>

      <div class="relative mx-auto max-w-3xl text-center">
        <div class="mb-7 flex items-center justify-center gap-4">
          <span class="h-px w-14 bg-gradient-to-r from-transparent to-line-strong" />
          <span class="label-caps">Breath of the Wild</span>
          <span class="h-px w-14 bg-gradient-to-l from-transparent to-line-strong" />
        </div>

        <h1 class="serif text-[34px] leading-[1.25] tracking-tight text-ink sm:text-[46px]">
          {{ t("home.hero") }}
        </h1>
        <p class="mx-auto mt-5 max-w-xl text-[13.5px] leading-[1.9] text-dim">{{ t("home.sub") }}</p>

        <label
          class="dropzone ornament group mt-11 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[14px] px-6 py-14 transition-colors"
          :class="dragging ? 'border-gold bg-gold/8' : ''"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <input type="file" class="hidden" webkitdirectory directory multiple @change="onPick" />
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" class="text-gold">
            <path d="M12 15V4m0 0L8 8m4-4 4 4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
          </svg>
          <span class="serif text-[15px] tracking-wide text-ink">{{ loading ? t("home.loading") : t("home.drop") }}</span>
          <span class="text-[11.5px] text-faint">{{ t("home.dropHint") }}</span>
        </label>

        <p v-if="error" class="mx-auto mt-5 max-w-lg rounded-[8px] border border-danger/40 bg-danger/8 px-4 py-2 text-xs text-danger">{{ error }}</p>

        <div class="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] tracking-[0.12em] text-faint">
          <span>MacNativeGames</span><span class="text-gold/50">✦</span>
          <span>Cemu</span><span class="text-gold/50">✦</span>
          <span>Yuzu</span><span class="text-gold/50">✦</span>
          <span>Ryujinx</span><span class="text-gold/50">✦</span>
          <span>iCloud</span>
        </div>
        <p class="mt-2 text-[10.5px] text-faint/80">{{ t("home.single") }}</p>
      </div>
    </section>

    <section>
      <div class="section-title mb-5">{{ t("home.history") }}</div>

      <div v-if="store.history.length === 0" class="panel ornament px-6 py-10 text-center">
        <p class="serif text-[13px] text-faint">{{ t("home.noHistory") }}</p>
      </div>
      <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="item in store.history"
          :key="item.id"
          class="panel group flex items-center justify-between px-5 py-4 text-left transition-colors hover:border-line-strong hover:bg-panel-strong"
          @click="open(item.id)"
        >
          <div>
            <div class="serif text-[19px] tracking-wide text-ink">{{ formatDuration(item.report.playtimeSec, item.report.locale) }}</div>
            <div class="mt-1.5 text-[10.5px] tracking-wide text-faint">{{ item.report.source.versionLabel }} · {{ item.label }}</div>
          </div>
          <div class="flex items-center gap-3 text-[11px] text-dim">
            <span class="serif">{{ item.report.progress.shrines.have }}<span class="text-faint">/{{ item.report.progress.shrines.total }}</span></span>
            <span class="text-gold opacity-0 transition-opacity group-hover:opacity-100">→</span>
          </div>
        </button>
      </div>
    </section>
  </div>
</template>
