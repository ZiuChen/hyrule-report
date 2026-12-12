<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import {
  ACHIEVEMENT_LOCALES, CATEGORY, TABLES, killDisplayName, localise,
  type Report
} from "@hyrule-report/botw"
import { formatDuration } from "@hyrule-report/card"
import { useReportStore } from "@/stores/report"
import type { AppLocale } from "@/i18n"
import { compendiumIcon } from "@/lib/icons"
import { privacyKey } from "@/lib/privacy"
import Card from "@/components/ui/Card.vue"
import Badge from "@/components/ui/Badge.vue"
import Button from "@/components/ui/Button.vue"
import Ring from "@/components/ui/Ring.vue"

const props = defineProps<{ id: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const store = useReportStore()
const report = ref<Report | null>(null)

onMounted(async () => {
  report.value = store.current && store.history.some((h) => h.id === props.id) ? store.current : await store.load(props.id)
  if (!report.value) await router.replace({ name: "home" })
  await store.refresh()
})

const ringDefs = computed(() => {
  const r = report.value
  if (!r) return []
  return [
    { id: "shrines", label: t("card.labelShrines"), m: r.progress.shrines, color: "#7ff5d4" },
    { id: "towers", label: t("card.labelTowers"), m: r.progress.towers, color: "#78c8ff" },
    { id: "beasts", label: t("card.labelBeasts"), m: r.progress.beasts, color: "#ffd479" },
    { id: "koroks", label: t("card.labelKoroks"), m: r.progress.koroks, color: "#c39bff" },
    { id: "locations", label: t("card.labelLocations"), m: r.progress.locations, color: "#ff9f8a" },
    { id: "compendium", label: t("card.labelCompendium"), m: r.progress.compendium, color: "#8ff0a4" }
  ]
})

const topKills = computed(() => {
  const r = report.value
  if (!r) return []
  const top = r.kills.kinds.slice(0, 8)
  const max = top.length > 0 ? top[0].n : 1
  return top.map((k) => ({ ...k, name: killDisplayName(k, locale.value as AppLocale), pct: k.n / max }))
})

function catName(c: string): string {
  return localise(CATEGORY, c, locale.value as AppLocale)
}

function achievementName(id: string): string {
  const entry = ACHIEVEMENT_LOCALES[id]
  return entry ? entry[locale.value as AppLocale] ?? entry.en : id
}

function fmtStamp(ms: number | null): string {
  if (!ms) return t("report.none")
  return new Date(ms).toLocaleString(locale.value)
}

const compendiumGroups = computed(() => {
  const r = report.value
  if (!r) return []
  const buckets: Record<string, { index: number; actor: string }[]> = {}
  TABLES.compendium.forEach((entry, index) => {
    ;(buckets[entry.category] ??= []).push({ index, actor: entry.actor })
  })
  return Object.entries(buckets).map(([cat, cells]) => ({
    cat,
    cells,
    have: r.compendium.byCategory[cat]?.have ?? 0,
    total: cells.length
  }))
})

function gotoCard(): void { void router.push({ name: "card", params: { id: props.id } }) }
function gotoCompare(): void { void router.push({ name: "compare" }) }
</script>

<template>
  <div v-if="!report" class="py-24 text-center text-sm text-faint">{{ t("common.loading") }}</div>

  <div v-else class="flex flex-col gap-6">
    <!-- hero -->
    <Card glow class="grain">
      <div class="flex flex-wrap items-start justify-between gap-6">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{{ t("report.slot") }} {{ report.slot + 1 }}</Badge>
            <Badge>{{ report.source.versionLabel }}</Badge>
            <Badge v-if="report.source.kind !== 'directory'">{{ report.source.kind }}</Badge>
            <Badge :tone="report.consistency.score >= 90 ? 'accent' : report.consistency.score >= 60 ? 'gold' : 'danger'">
              {{ t("report.consistency") }} {{ report.consistency.score }}
            </Badge>
          </div>
          <div class="mt-6 text-[11px] tracking-[0.2em] text-faint">{{ t("report.playtime").toUpperCase() }}</div>
          <div class="font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
            {{ formatDuration(report.playtimeSec, locale) }}
          </div>
          <div v-if="report.hostPlaytimeSec" class="mt-2 text-sm text-gold/80">
            {{ t("report.hostPlaytime") }} · {{ formatDuration(report.hostPlaytimeSec, locale) }}
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <Button @click="gotoCard">{{ t("report.openCard") }}</Button>
          <Button variant="outline" @click="gotoCompare">{{ t("report.compare") }}</Button>
        </div>
      </div>
    </Card>

    <!-- stats -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div v-for="s in [
        { label: t('report.hearts'), value: String(report.player.hearts) },
        { label: t('report.stamina'), value: String(Math.round(report.player.stamina * 100) / 100) },
        { label: t('report.rupees'), value: String(report.player.rupees) },
        { label: t('report.keys'), value: String(report.source.header.keys) },
        { label: t('report.size'), value: (report.source.size / 1024).toFixed(0) + ' KB' },
        { label: t('report.position'), value: report.position ? (report.position.map ?? '-') : '-' }
      ]" :key="s.label" class="panel px-4 py-3">
        <div class="text-[10px] tracking-[0.16em] text-faint">{{ s.label.toUpperCase() }}</div>
        <div class="mt-1 font-display text-xl text-ink">{{ s.value }}</div>
      </div>
    </div>

    <!-- progress -->
    <Card>
      <h2 class="mb-5 font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.progress").toUpperCase() }}</h2>
      <div class="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
        <div v-for="ring in ringDefs" :key="ring.id" class="flex flex-col items-center">
          <div class="relative">
            <Ring :pct="ring.m.total ? ring.m.have / ring.m.total : 0" :color="ring.color" />
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="font-display text-xl text-ink">{{ ring.m.have }}</span>
              <span class="text-[10px] text-faint">/ {{ ring.m.total }}</span>
            </div>
          </div>
          <span class="mt-3 text-xs text-dim">{{ ring.label }}</span>
        </div>
      </div>
    </Card>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- kills -->
      <Card>
        <div class="mb-4 flex items-baseline justify-between">
          <h2 class="font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.kills").toUpperCase() }}</h2>
          <span class="text-xs text-accent">{{ t("report.killTotal", { n: report.kills.total }) }}</span>
        </div>
        <div v-if="topKills.length === 0" class="py-8 text-center text-sm text-faint">{{ t("report.killsEmpty") }}</div>
        <div v-else class="flex flex-col gap-3">
          <div v-for="k in topKills" :key="k.slug" class="flex items-center gap-3">
            <span class="w-32 shrink-0 truncate text-sm text-ink">{{ k.name }}</span>
            <div class="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
              <div class="h-full rounded-full bg-gradient-to-r from-accent to-sky" :style="{ width: Math.max(4, k.pct * 100) + '%' }" />
            </div>
            <span class="w-8 text-right font-display text-sm text-accent">{{ k.n }}</span>
          </div>
        </div>
      </Card>

      <!-- consistency + privacy -->
      <Card>
        <div class="mb-3 flex items-baseline justify-between">
          <h2 class="font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.consistency").toUpperCase() }}</h2>
          <span class="font-display text-lg text-ink">{{ t("consistency.score", { n: report.consistency.score }) }}</span>
        </div>
        <p v-if="report.consistency.issues.length === 0" class="text-sm text-accent">{{ t("consistency.clean") }}</p>
        <ul v-else class="flex flex-col gap-2">
          <li v-for="issue in report.consistency.issues" :key="issue.id" class="flex gap-2 text-xs text-gold">
            <span class="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
            <span>{{ t("consistency." + issue.id, issue.params ?? {}) }}</span>
          </li>
        </ul>
        <p class="mt-3 text-[11px] leading-relaxed text-faint">{{ t("consistency.explain") }}</p>

        <div class="mt-6 border-t border-white/6 pt-4">
          <h3 class="mb-2 font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.privacy").toUpperCase() }}</h3>
          <p v-if="report.privacy.risks.length === 0" class="text-sm text-accent">{{ t("privacy.clean") }}</p>
          <ul v-else class="flex flex-col gap-1.5">
            <li v-for="r in report.privacy.risks" :key="r.id" class="flex items-center gap-2 text-xs">
              <Badge :tone="r.level === 'high' ? 'danger' : r.level === 'medium' ? 'gold' : 'dim'">{{ t("privacy." + r.level) }}</Badge>
              <span class="text-dim">{{ t("privacy." + privacyKey(r.id, r.level), r.params ?? {}) }}</span>
            </li>
          </ul>
        </div>
      </Card>
    </div>

    <!-- compendium -->
    <Card>
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.compendium").toUpperCase() }}</h2>
        <span class="text-xs text-dim">{{ t("report.compendiumRegistered", { n: report.compendium.registered, total: report.compendium.total }) }}</span>
      </div>
      <div class="mb-4 flex flex-wrap gap-2">
        <Badge v-for="(v, k) in report.compendium.byCategory" :key="k">{{ catName(String(k)) }} {{ v.have }}/{{ v.total }}</Badge>
      </div>
      <p v-if="report.compendium.registered === 0" class="rounded-xl border border-white/6 bg-white/[0.02] px-4 py-6 text-center text-xs text-faint">
        {{ t("report.compendiumEmpty") }}
      </p>
      <div v-else class="flex flex-col gap-4">
        <div v-for="group in compendiumGroups" :key="group.cat">
          <div class="mb-2 flex items-baseline gap-2">
            <span class="text-xs text-dim">{{ catName(group.cat) }}</span>
            <span class="text-[10px] text-faint">{{ group.have }} / {{ group.total }}</span>
          </div>
          <div class="flex flex-wrap gap-1">
            <div
              v-for="cell in group.cells"
              :key="cell.actor"
              :title="cell.actor"
              class="h-6 w-6 overflow-hidden rounded-[5px] border"
              :class="report.compendium.flags[cell.index] ? 'border-accent/25 bg-white/5' : 'border-white/6 bg-white/[0.025]'"
            >
              <img
                v-if="report.compendium.flags[cell.index]"
                :src="compendiumIcon(cell.actor)"
                class="h-full w-full object-cover"
                loading="lazy"
                @error="(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')"
              />
            </div>
          </div>
        </div>
      </div>
    </Card>

    <!-- achievements -->
    <Card>
      <div class="mb-4 flex items-baseline justify-between">
        <h2 class="font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.achievements").toUpperCase() }}</h2>
        <span class="text-xs text-gold">{{ report.achievements.filter((a) => a.unlocked).length }} / {{ report.achievements.length }}</span>
      </div>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <div
          v-for="a in report.achievements"
          :key="a.id"
          class="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors"
          :class="a.unlocked ? 'border-accent/30 bg-accent/8' : 'border-white/6 bg-white/[0.015]'"
        >
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold"
            :class="a.unlocked ? 'bg-accent/20 text-accent' : 'bg-white/5 text-faint'"
          >{{ a.unlocked ? '✓' : Math.round(a.progress * 100) + '%' }}</span>
          <span class="truncate text-xs" :class="a.unlocked ? 'text-ink' : 'text-faint'">{{ achievementName(a.id) }}</span>
        </div>
      </div>
    </Card>

    <!-- slots + source -->
    <div class="grid gap-6 lg:grid-cols-2">
      <Card>
        <h2 class="mb-4 font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.slots").toUpperCase() }}</h2>
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-[10px] uppercase tracking-wider text-faint">
              <th class="pb-2 font-normal">#</th>
              <th class="pb-2 font-normal">{{ t("report.playtime") }}</th>
              <th class="pb-2 font-normal">{{ t("report.hearts") }}</th>
              <th class="pb-2 font-normal">{{ t("report.loggedAt") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in report.slots" :key="s.slot" class="border-t border-white/5" :class="s.slot === report.slot ? 'text-accent' : 'text-dim'">
              <td class="py-2 font-display">{{ s.slot + 1 }}</td>
              <td class="py-2">{{ formatDuration(s.playtimeSec, locale) }}</td>
              <td class="py-2">{{ s.hearts }}</td>
              <td class="py-2 text-[11px]">{{ s.mtime ? new Date(s.mtime).toLocaleString(locale) : '-' }}</td>
            </tr>
          </tbody>
        </table>
      </Card>

      <Card>
        <h2 class="mb-4 font-display text-sm font-semibold tracking-[0.18em] text-dim">{{ t("report.source").toUpperCase() }}</h2>
        <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-xs">
          <dt class="text-faint">{{ t("report.version") }}</dt><dd class="text-dim">{{ report.source.versionLabel }} (0x{{ report.source.version.toString(16) }})</dd>
          <dt class="text-faint">{{ t("report.size") }}</dt><dd class="text-dim">{{ report.source.size.toLocaleString(locale) }} B</dd>
          <dt class="text-faint">{{ t("report.keys") }}</dt><dd class="text-dim">{{ report.source.header.keys.toLocaleString(locale) }} / {{ report.source.header.records.toLocaleString(locale) }}</dd>
          <dt class="text-faint">{{ t("report.loggedAt") }}</dt><dd class="text-dim">{{ fmtStamp(report.saveMtime) }}</dd>
        </dl>
        <p v-if="report.source.warnings.length" class="mt-4 rounded-lg border border-gold/20 bg-gold/5 px-3 py-2 text-[11px] text-gold">
          {{ report.source.warnings.join(' · ') }}
        </p>
      </Card>
    </div>
  </div>
</template>
