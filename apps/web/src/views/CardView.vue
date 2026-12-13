<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { buildCardModel, renderCard, CARD_WIDTH, CARD_HEIGHT, type CardModel } from "@hyrule-report/card"
import { encode } from "qrcode-encoder"
import type { Report } from "@hyrule-report/botw"
import { useReportStore } from "@/stores/report"
import { buildLabels } from "@/lib/cardLabels"
import { PROJECT_URL } from "@/lib/config"
import { encodeShare } from "@/lib/share"
import { useTheme } from "@/lib/theme"
import { type AppLocale } from "@/i18n"
import CardLive from "@/components/CardLive.vue"
import Button from "@/components/ui/Button.vue"

const props = defineProps<{ id: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const store = useReportStore()
const { resolved } = useTheme()
const report = ref<Report | null>(null)
const exporting = ref(false)
const copied = ref(false)

onMounted(async () => {
  report.value = store.current ?? (await store.load(props.id))
  if (!report.value) await router.replace({ name: "home" })
})

const model = computed<CardModel | null>(() => {
  if (!report.value) return null
  const base = buildCardModel(report.value, buildLabels(t, locale.value as AppLocale))
  return { ...base, url: PROJECT_URL, qr: encode(PROJECT_URL) }
})

function loadImage(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

async function download(): Promise<void> {
  if (!report.value || !model.value) return
  exporting.value = true
  try {
    const scale = 2
    const canvas = document.createElement("canvas")
    canvas.width = CARD_WIDTH * scale
    canvas.height = CARD_HEIGHT * scale
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const all = [...model.value.kills, ...model.value.bossKills]
    const loaded = await Promise.all(all.map((k) => loadImage(k.icon)))
    const images: Record<string, HTMLImageElement | null> = {}
    all.forEach((k, i) => { images[k.slug] = loaded[i] })
    ctx.scale(scale, scale)
    renderCard(ctx, model.value, CARD_WIDTH, CARD_HEIGHT, { theme: resolved.value, images })
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "hyrule-report-" + report.value!.slot + ".png"
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    }, "image/png")
  } finally {
    exporting.value = false
  }
}

async function copyLink(): Promise<void> {
  if (!report.value) return
  const r = report.value
  const payload = {
    v: r.source.versionLabel, s: r.slot + 1, p: r.playtimeSec,
    h: r.player.hearts, st: Math.round(r.player.stamina * 100) / 100, r: r.player.rupees,
    w: r.progress.weapons.have, k: r.kills.total,
    sh: r.progress.shrines.have, t: r.progress.towers.have, b: r.progress.beasts.have,
    ko: r.progress.koroks.have, l: r.progress.locations.have, c: r.progress.compendium.have,
    tk: r.kills.normal.slice(0, 4).map((x) => [x.slug, x.n] as [string, number]),
    tb: r.kills.bosses.slice(0, 4).map((x) => [x.slug, x.n] as [string, number]),
    g: r.grade.letter
  }
  await navigator.clipboard.writeText(location.origin + location.pathname + "#/s?d=" + encodeShare(payload))
  copied.value = true
  setTimeout(() => { copied.value = false }, 1800)
}
</script>

<template>
  <div v-if="!report || !model" class="py-24 text-center text-sm text-faint">{{ t("common.loading") }}</div>

  <div v-else class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
    <div class="min-w-0 scroll-mt-24">
      <CardLive :model="model" />
      <p class="serif mt-5 text-center text-[11px] tracking-[0.16em] text-faint">{{ t("card.hint") }}</p>
    </div>

    <div class="flex flex-col gap-4">
      <div class="panel ornament p-5">
        <div class="section-title mb-4">{{ t("card.title") }}</div>
        <div class="flex flex-col gap-2">
          <Button :disabled="exporting" @click="download">{{ exporting ? t("card.exporting") : t("card.export") }}</Button>
          <Button variant="outline" @click="copyLink">{{ copied ? t("card.copied") : t("card.share") }}</Button>
          <Button variant="outline" @click="router.push({ name: 'report', params: { id: props.id } })">{{ t("card.openReport") }}</Button>
          <Button variant="ghost" @click="router.back()">{{ t("common.back") }}</Button>
        </div>
      </div>
    </div>
  </div>
</template>