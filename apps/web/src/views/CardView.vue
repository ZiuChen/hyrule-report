<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { buildCardModel, renderCard, CARD_WIDTH, CARD_HEIGHT, type CardModel } from "@hyrule-report/card"
import type { Report } from "@hyrule-report/botw"
import { useReportStore } from "@/stores/report"
import { buildLabels } from "@/lib/cardLabels"
import { type AppLocale } from "@/i18n"
import CardLive from "@/components/CardLive.vue"
import Button from "@/components/ui/Button.vue"
import Card from "@/components/ui/Card.vue"

const props = defineProps<{ id: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const store = useReportStore()
const report = ref<Report | null>(null)
const exporting = ref(false)
const copied = ref(false)

onMounted(async () => {
  report.value = store.current ?? (await store.load(props.id))
  if (!report.value) await router.replace({ name: "home" })
})

const model = computed<CardModel | null>(() => {
  if (!report.value) return null
  return buildCardModel(report.value, buildLabels(t, locale.value as AppLocale))
})

function download(): void {
  if (!report.value || !model.value) return
  exporting.value = true
  const scale = 2
  const canvas = document.createElement("canvas")
  canvas.width = CARD_WIDTH * scale
  canvas.height = CARD_HEIGHT * scale
  const ctx = canvas.getContext("2d")
  if (!ctx) { exporting.value = false; return }
  ctx.scale(scale, scale)
  renderCard(ctx, model.value)
  canvas.toBlob((blob) => {
    exporting.value = false
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "hyrule-report-" + report.value!.slot + ".png"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }, "image/png")
}

async function copyLink(): Promise<void> {
  if (!report.value) return
  const r = report.value
  const payload = {
    s: r.slot + 1,
    p: r.playtimeSec,
    h: r.player.hearts,
    k: r.kills.total,
    sh: r.progress.shrines.have,
    t: r.progress.towers.have,
    b: r.progress.beasts.have,
    ko: r.progress.koroks.have,
    l: r.progress.locations.have,
    c: r.progress.compendium.have,
    v: r.source.versionLabel
  }
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
  await navigator.clipboard.writeText(location.origin + location.pathname + "#/card?" + encoded)
  copied.value = true
  setTimeout(() => { copied.value = false }, 1800)
}
</script>

<template>
  <div v-if="!report || !model" class="py-24 text-center text-sm text-faint">{{ t("common.loading") }}</div>

  <div v-else class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
    <div class="min-w-0">
      <CardLive :model="model" />
      <p class="mt-4 text-center text-[11px] tracking-wide text-faint">{{ t("card.hint") }}</p>
    </div>

    <div class="flex flex-col gap-4">
      <Card>
        <h2 class="mb-3 font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("card.title").toUpperCase() }}</h2>
        <div class="flex flex-col gap-2">
          <Button :disabled="exporting" @click="download">{{ exporting ? t("card.exporting") : t("card.export") }}</Button>
          <Button variant="outline" @click="copyLink">{{ copied ? t("card.copied") : t("card.share") }}</Button>
          <Button variant="ghost" @click="router.back()">{{ t("common.back") }}</Button>
        </div>
      </Card>

      <Card>
        <h3 class="mb-3 font-display text-xs font-semibold tracking-[0.18em] text-faint">{{ t("report.consistency").toUpperCase() }}</h3>
        <div class="flex items-baseline gap-2">
          <span class="font-display text-3xl text-ink">{{ model.score }}</span>
          <span class="text-xs text-faint">/ 100</span>
        </div>
        <p class="mt-2 text-[11px] leading-relaxed text-faint">{{ t("consistency.explain") }}</p>
      </Card>
    </div>
  </div>
</template>
