<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { formatDuration } from "@hyrule-report/card"
import { useReportStore } from "@/stores/report"
import type { StoredReport } from "@/lib/db"
import Card from "@/components/ui/Card.vue"
import Badge from "@/components/ui/Badge.vue"
import Button from "@/components/ui/Button.vue"

const { t, locale } = useI18n()
const router = useRouter()
const store = useReportStore()
const picked = ref<string[]>([])

onMounted(() => { void store.refresh() })

const selected = computed(() => store.history.filter((h) => picked.value.includes(h.id)))

function toggle(id: string): void {
  if (picked.value.includes(id)) {
    picked.value = picked.value.filter((x) => x !== id)
    return
  }
  picked.value = [...picked.value.slice(-1), id]
}

function rows(a: StoredReport, b: StoredReport) {
  return [
    { label: t("compare.playtime"), a: formatDuration(a.report.playtimeSec, locale.value), b: formatDuration(b.report.playtimeSec, locale.value) },
    { label: t("compare.shrines"), a: a.report.progress.shrines.have + " / " + a.report.progress.shrines.total, b: b.report.progress.shrines.have + " / " + b.report.progress.shrines.total },
    { label: t("card.labelTowers"), a: String(a.report.progress.towers.have), b: String(b.report.progress.towers.have) },
    { label: t("card.labelKoroks"), a: String(a.report.progress.koroks.have), b: String(b.report.progress.koroks.have) },
    // The game only stores a capped counter per species; there is no total.
    { label: t("report.kills"), a: t("report.killTotal", { n: a.report.kills.kinds.length }), b: t("report.killTotal", { n: b.report.kills.kinds.length }) },
    { label: t("report.achievements"), a: String(a.report.achievements.filter((x) => x.unlocked).length), b: String(b.report.achievements.filter((x) => x.unlocked).length) }
  ]
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-baseline justify-between">
      <h1 class="font-display text-2xl font-semibold text-ink">{{ t("compare.title") }}</h1>
      <Button variant="ghost" @click="router.push('/')">{{ t("common.back") }}</Button>
    </div>

    <Card v-if="store.history.length === 0">
      <p class="py-10 text-center text-sm text-faint">{{ t("compare.empty") }}</p>
    </Card>

    <template v-else>
      <Card>
        <p class="mb-3 text-xs text-faint">{{ t("compare.hint") }}</p>
        <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="h in store.history"
            :key="h.id"
            class="flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition-colors"
            :class="picked.includes(h.id) ? 'border-accent/40 bg-accent/10 text-ink' : 'border-white/8 text-dim hover:bg-white/5'"
            @click="toggle(h.id)"
          >
            <span class="truncate">{{ h.label }}</span>
            <span class="ml-2 shrink-0 text-[11px] text-faint">{{ h.report.source.versionLabel }}</span>
          </button>
        </div>
      </Card>

      <Card v-if="selected.length === 2">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-[10px] uppercase tracking-wider text-faint">
              <th class="w-1/3 pb-3 text-left font-normal">{{ t("compare.difference") }}</th>
              <th class="pb-3 text-left font-normal">{{ selected[0].label }}</th>
              <th class="pb-3 text-left font-normal">{{ selected[1].label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows(selected[0], selected[1])" :key="row.label" class="border-t border-white/5">
              <td class="py-2.5 text-faint">{{ row.label }}</td>
              <td class="py-2.5 text-ink">{{ row.a }}</td>
              <td class="py-2.5 text-ink">{{ row.b }}</td>
            </tr>
          </tbody>
        </table>
        <div class="mt-4 flex gap-2">
          <Badge tone="accent">{{ selected[0].report.source.kind }}</Badge>
          <Badge>{{ selected[1].report.source.kind }}</Badge>
        </div>
      </Card>
      <Card v-else>
        <p class="py-8 text-center text-sm text-faint">{{ t("compare.hint") }}</p>
      </Card>
    </template>
  </div>
</template>
