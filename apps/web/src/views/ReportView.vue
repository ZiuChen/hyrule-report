<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import {
  ACHIEVEMENT_LOCALES, CATEGORY, TABLES, killDisplayName, localise, officialName,
  type Report
} from "@hyrule-report/botw"
import { formatDuration } from "@hyrule-report/card"
import { useReportStore } from "@/stores/report"
import type { AppLocale } from "@/i18n"
import { compendiumIcon, enemyIcon } from "@/lib/icons"
import { privacyKey } from "@/lib/privacy"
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

const RING_COLORS = ["var(--color-gold)", "var(--color-accent)", "var(--color-gold-soft)", "var(--color-gold)", "var(--color-accent)", "var(--color-sky)"]

const ringDefs = computed(() => {
  const r = report.value
  if (!r) return []
  return [
    { id: "shrines", label: t("card.labelShrines"), m: r.progress.shrines },
    { id: "towers", label: t("card.labelTowers"), m: r.progress.towers },
    { id: "beasts", label: t("card.labelBeasts"), m: r.progress.beasts },
    { id: "koroks", label: t("card.labelKoroks"), m: r.progress.koroks },
    { id: "locations", label: t("card.labelLocations"), m: r.progress.locations },
    { id: "compendium", label: t("card.labelCompendium"), m: r.progress.compendium }
  ].map((x, i) => ({ ...x, color: RING_COLORS[i] }))
})

const topKills = computed(() => {
  const r = report.value
  if (!r) return []
  const top = r.kills.kinds.slice(0, 10)
  const max = top.length > 0 ? top[0].n : 1
  return top.map((k) => ({ ...k, name: killDisplayName(k, locale.value as AppLocale), pct: k.n / max, icon: enemyIcon(k.slug) }))
})

const bossKills = computed(() => {
  const r = report.value
  if (!r) return []
  const merged = new Map<string, { slug: string; name: string; n: number; icon: string | null }>()
  for (const k of r.kills.bosses) {
    const name = killDisplayName(k, locale.value as AppLocale)
    const found = merged.get(name)
    if (found) {
      found.n += k.n
      found.icon = found.icon ?? enemyIcon(k.slug)
    } else {
      merged.set(name, { slug: k.slug, name, n: k.n, icon: enemyIcon(k.slug) })
    }
  }
  return [...merged.values()].sort((a, b) => b.n - a.n)
})

const compendiumGroups = computed(() => {
  const r = report.value
  if (!r) return []
  const buckets: Record<string, { index: number; actor: string }[]> = {}
  TABLES.compendium.forEach((entry, index) => {
    ;(buckets[entry.category] ??= []).push({ index, actor: entry.actor })
  })
  return Object.entries(buckets).map(([cat, cells]) => ({
    cat, cells,
    have: r.compendium.byCategory[cat]?.have ?? 0,
    total: cells.length
  }))
})

const stats = computed(() => {
  const r = report.value
  if (!r) return []
  return [
    { label: t("report.hearts"), value: String(r.player.hearts) },
    { label: t("report.stamina"), value: String(Math.round(r.player.stamina * 100) / 100) },
    { label: t("report.rupees"), value: String(r.player.rupees) },
    { label: t("report.keys"), value: String(r.source.header.keys) },
    { label: t("report.size"), value: (r.source.size / 1024).toFixed(0) + " KB" },
    { label: t("report.position"), value: r.position ? (r.position.map ?? "—") : "—" }
  ]
})

function catName(c: string): string {
  return localise(CATEGORY, c, locale.value as AppLocale)
}

function shrineLabel(index: number): string {
  const key = "Dungeon" + String(index).padStart(3, "0")
  return officialName("shrine", key, locale.value as AppLocale) ?? key
}

function actorLabel(actor: string): string {
  return officialName("compendium", actor, locale.value as AppLocale) ?? actor
}

function achievementName(id: string): string {
  const entry = ACHIEVEMENT_LOCALES[id]
  return entry ? entry[locale.value as AppLocale] ?? entry.en : id
}

function fmtStamp(ms: number | null): string {
  if (!ms) return t("report.none")
  return new Date(ms).toLocaleString(locale.value)
}

function gotoCard(): void { void router.push({ name: "card", params: { id: props.id } }) }
function gotoCompare(): void { void router.push({ name: "compare" }) }
</script>

<template>
  <div v-if="!report" class="py-24 text-center text-sm text-faint">{{ t("common.loading") }}</div>

  <div v-else class="flex flex-col gap-5">
    <!-- hero -->
    <section class="panel ornament px-7 py-6">
      <div class="flex flex-wrap items-start justify-between gap-6">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{{ t("report.slot") }} {{ report.slot + 1 }}</Badge>
            <Badge>{{ report.source.versionLabel }}</Badge>
            <Badge v-if="report.source.kind !== 'directory'">{{ report.source.kind }}</Badge>
          </div>
          <div class="label-caps mt-6">{{ t("report.playtime") }}</div>
          <div class="serif mt-1 text-[44px] leading-[1.15] tracking-tight text-ink sm:text-[54px]">
            {{ formatDuration(report.playtimeSec, locale) }}
          </div>
          <div v-if="report.hostPlaytimeSec" class="mt-2 text-[12px] text-gold">
            {{ t("report.hostPlaytime") }} · {{ formatDuration(report.hostPlaytimeSec, locale) }}
          </div>
        </div>
        <div class="flex flex-wrap gap-2 pt-1">
          <Button @click="gotoCard">{{ t("report.openCard") }}</Button>
          <Button variant="outline" @click="gotoCompare">{{ t("report.compare") }}</Button>
        </div>
      </div>
    </section>

    <!-- stats -->
    <section class="panel grid grid-cols-2 gap-0 overflow-hidden sm:grid-cols-3 lg:grid-cols-6">
      <div v-for="(s, i) in stats" :key="s.label" class="px-5 py-4" :class="i > 0 ? 'border-l border-line/60' : ''">
        <div class="label-caps !text-[0.62rem]">{{ s.label }}</div>
        <div class="serif mt-1 text-[22px] text-ink">{{ s.value }}</div>
      </div>
    </section>

    <!-- progress -->
    <section class="panel ornament px-7 py-6">
      <div class="section-title mb-7">{{ t("report.progress") }}</div>
      <div class="grid grid-cols-3 gap-8 sm:grid-cols-6">
        <div v-for="ring in ringDefs" :key="ring.id" class="flex flex-col items-center">
          <div class="relative">
            <Ring :pct="ring.m.total ? ring.m.have / ring.m.total : 0" :color="ring.color" :size="86" />
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="serif text-[21px] leading-none text-ink">{{ ring.m.have }}</span>
              <span class="mt-1 text-[9.5px] text-faint">/ {{ ring.m.total }}</span>
            </div>
          </div>
          <span class="mt-3 text-[11.5px] text-dim">{{ ring.label }}</span>
        </div>
      </div>
    </section>

    <div class="grid items-start gap-5 lg:grid-cols-3">
      <!-- kills -->
      <section class="panel ornament px-6 py-5 lg:col-span-2">
        <div class="section-title mb-1">{{ t("report.kills") }}</div>
        <div class="mb-3 text-right text-[11px] text-gold">{{ t("report.killTotal", { n: report.kills.total }) }}</div>

        <p v-if="topKills.length === 0" class="py-8 text-center text-sm text-faint">{{ t("report.killsEmpty") }}</p>
        <div v-else class="flex flex-col">
          <div v-for="k in topKills" :key="k.slug" class="flex items-center gap-3 border-b border-line/40 py-2 last:border-0">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line-strong bg-panel-strong">
              <img
                v-if="k.icon"
                :src="k.icon"
                class="h-full w-full scale-[1.3] object-cover"
                loading="lazy"
                alt=""
                @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
              />
              <span v-else class="h-1.5 w-1.5 rotate-45 bg-gold/70" />
            </span>
            <span class="w-[136px] shrink-0 truncate text-[13px] text-ink">{{ k.name }}</span>
            <span class="h-[3px] flex-1 overflow-hidden rounded-full bg-line/60">
              <span class="block h-full rounded-full bg-gradient-to-r from-gold to-gold-soft" :style="{ width: Math.max(4, k.pct * 100) + '%' }" />
            </span>
            <span class="serif w-7 text-right text-[13px] text-gold">{{ k.n }}</span>
          </div>
        </div>
      </section>

      <!-- bosses -->
      <section class="panel ornament px-6 py-5">
        <div class="section-title mb-1">{{ t("report.bosses") }}</div>
        <div class="mb-3 text-right text-[11px] text-gold">{{ t("report.killTotal", { n: report.kills.bossTotal }) }}</div>

        <p v-if="bossKills.length === 0" class="py-8 text-center text-[11.5px] text-faint">{{ t("report.bossesEmpty") }}</p>
        <div v-else class="flex flex-col">
          <div v-for="k in bossKills" :key="k.slug" class="flex items-center gap-3 border-b border-line/40 py-2 last:border-0">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line-strong bg-panel-strong">
              <img
                v-if="k.icon"
                :src="k.icon"
                class="h-full w-full scale-[1.3] object-cover"
                loading="lazy"
                alt=""
                @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
              />
              <span v-else class="h-1.5 w-1.5 rotate-45 bg-gold/70" />
            </span>
            <span class="min-w-0 flex-1 truncate text-[12.5px] text-ink">{{ k.name }}</span>
            <span class="serif text-[13px] text-gold">{{ k.n }}</span>
          </div>
        </div>
      </section>

      <!-- privacy -->
      <section class="panel ornament px-6 py-5 lg:col-span-3">

        <div class="section-title mb-3">{{ t("report.privacy") }}</div>
        <p v-if="report.privacy.risks.length === 0" class="text-[13px] text-accent">{{ t("privacy.clean") }}</p>
        <ul v-else class="flex flex-wrap gap-x-6 gap-y-2">
          <li v-for="r in report.privacy.risks" :key="r.id" class="flex items-center gap-2 text-[11.5px]">
            <Badge :tone="r.level === 'high' ? 'danger' : r.level === 'medium' ? 'gold' : 'dim'">{{ t("privacy." + r.level) }}</Badge>
            <span class="text-dim">{{ t("privacy." + privacyKey(r.id, r.level), r.params ?? {}) }}</span>
          </li>
        </ul>
      </section>
    </div>

    <!-- shrines -->
    <section class="panel ornament px-7 py-6">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <div class="section-title flex-1">{{ t("report.shrines") }}</div>
        <div class="flex items-center gap-4 text-[10.5px] text-faint">
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-[2px] bg-gold" />{{ t("report.shrineCleared") }} {{ report.shrineStates.filter((s) => s === 2).length }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-[2px] border border-gold/60" />{{ t("report.shrineEntered") }} {{ report.shrineStates.filter((s) => s === 1).length }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-[2px] border border-line" />{{ t("report.shrineUntouched") }} {{ report.shrineStates.filter((s) => s === 0).length }}</span>
        </div>
      </div>
      <div class="mt-5 grid gap-1.5" style="grid-template-columns: repeat(auto-fill, minmax(16px, 1fr))">
        <span
          v-for="(state, i) in report.shrineStates"
          :key="i"
          :title="shrineLabel(TABLES.dungeons[i].index)"
          class="aspect-square rounded-[2px] transition-colors"
          :class="state === 2 ? 'bg-gold' : state === 1 ? 'border border-gold/60 bg-gold/15' : 'border border-line/60'"
        />
      </div>
    </section>

    <!-- compendium -->
    <section class="panel ornament px-7 py-6">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <div class="section-title flex-1">{{ t("report.compendium") }}</div>
        <span class="text-[11px] text-dim">{{ t("report.compendiumRegistered", { n: report.compendium.registered, total: report.compendium.total }) }}</span>
      </div>

      <p v-if="report.compendium.registered === 0" class="mt-4 rounded-[8px] border border-line/60 px-4 py-6 text-center text-[11.5px] text-faint">
        {{ t("report.compendiumEmpty") }}
      </p>
      <div v-else class="mt-5 flex flex-col gap-4">
        <div v-for="group in compendiumGroups" :key="group.cat">
          <div class="mb-2 flex items-baseline gap-2">
            <span class="label-caps !text-[0.62rem]">{{ catName(group.cat) }}</span>
            <span class="text-[10px] text-faint">{{ group.have }} / {{ group.total }}</span>
          </div>
          <div class="flex flex-wrap gap-1">
            <div
              v-for="cell in group.cells"
              :key="cell.actor"
              :title="actorLabel(cell.actor)"
              class="h-6 w-6 overflow-hidden rounded-[3px] border"
              :class="report.compendium.flags[cell.index] ? 'border-line-strong bg-panel-strong' : 'border-line/40 bg-panel'"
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
    </section>

    <!-- achievements -->
    <section class="panel ornament px-7 py-6">
      <div class="flex items-baseline justify-between">
        <div class="section-title flex-1">{{ t("report.achievements") }}</div>
        <span class="text-[10.5px] text-faint">{{ t("report.achievementsNote") }}</span>
        <span class="serif ml-4 text-[13px] text-gold">{{ report.achievements.filter((a) => a.unlocked).length }} / {{ report.achievements.length }}</span>
      </div>
      <div class="mt-4 grid grid-cols-1 gap-x-6 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="a in report.achievements"
          :key="a.id"
          class="flex items-center gap-3 border-b border-line/40 py-2.5"
        >
          <span
            class="flex h-6 w-6 shrink-0 items-center justify-center rotate-45 border text-[9px]"
            :class="a.unlocked ? 'border-gold bg-gold/15' : 'border-line'"
          >
            <span class="-rotate-45" :class="a.unlocked ? 'text-gold' : 'text-faint'">{{ a.unlocked ? '✦' : '' }}</span>
          </span>
          <span class="flex-1 truncate text-[12.5px]" :class="a.unlocked ? 'text-ink' : 'text-faint'">{{ achievementName(a.id) }}</span>
          <span v-if="!a.unlocked" class="text-[10px] text-faint">{{ Math.round(a.progress * 100) }}%</span>
        </div>
      </div>
    </section>

    <!-- slots + source -->
    <div class="grid gap-5 lg:grid-cols-2">
      <section class="panel ornament px-6 py-5">
        <div class="section-title mb-4">{{ t("report.slots") }}</div>
        <table class="w-full text-[12.5px]">
          <thead>
            <tr class="text-left">
              <th class="label-caps pb-2 !text-[0.6rem] font-normal">#</th>
              <th class="label-caps pb-2 !text-[0.6rem] font-normal">{{ t("report.playtime") }}</th>
              <th class="label-caps pb-2 !text-[0.6rem] font-normal">{{ t("report.hearts") }}</th>
              <th class="label-caps pb-2 !text-[0.6rem] font-normal">{{ t("report.loggedAt") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in report.slots" :key="s.slot" class="border-t border-line/50" :class="s.slot === report.slot ? 'text-gold' : 'text-dim'">
              <td class="serif py-2">{{ s.slot + 1 }}</td>
              <td class="py-2">{{ formatDuration(s.playtimeSec, locale) }}</td>
              <td class="py-2">{{ s.hearts }}</td>
              <td class="py-2 text-[10.5px]">{{ s.mtime ? new Date(s.mtime).toLocaleString(locale) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="panel ornament px-6 py-5">
        <div class="section-title mb-4">{{ t("report.source") }}</div>
        <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[11.5px]">
          <dt class="text-faint">{{ t("report.version") }}</dt>
          <dd class="text-dim">{{ report.source.versionLabel }} (0x{{ report.source.version.toString(16) }})</dd>
          <dt class="text-faint">{{ t("report.size") }}</dt>
          <dd class="text-dim">{{ report.source.size.toLocaleString(locale) }} B</dd>
          <dt class="text-faint">{{ t("report.keys") }}</dt>
          <dd class="text-dim">{{ report.source.header.keys.toLocaleString(locale) }} / {{ report.source.header.records.toLocaleString(locale) }}</dd>
          <dt class="text-faint">{{ t("report.loggedAt") }}</dt>
          <dd class="text-dim">{{ fmtStamp(report.saveMtime) }}</dd>
        </dl>
        <p v-if="report.source.warnings.length" class="mt-4 rounded-[6px] border border-gold/30 bg-gold/8 px-3 py-2 text-[10.5px] text-gold">
          {{ report.source.warnings.join(' · ') }}
        </p>
      </section>
    </div>
  </div>
</template>