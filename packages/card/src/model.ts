import type { Report } from "@hyrule-report/botw"

export interface RingModel { id: string; label: string; have: number; total: number; pct: number; color: string }
export interface KillModel { slug: string; label: string; n: number; pct: number; icon: string | null }
export interface ChipModel { label: string; value: string }

export interface CardLabels {
  title: string
  subtitle: string
  playtime: string
  hostPlaytime: string
  kills: string
  killTotal: string
  achievements: string
  consistency: string
  noUpload: string
  slot: string
  footer: string
  chipHearts: string
  chipStamina: string
  chipRupees: string
  chipWeapons: string
  ringShrines: string
  ringTowers: string
  ringBeasts: string
  ringKoroks: string
  ringLocations: string
  ringCompendium: string
  killName: (k: { family: string; element: string | null; rank: string | null }) => string
  killIcon?: (slug: string) => string | null
}

export interface CardModel {
  title: string
  subtitle: string
  versionLabel: string
  slotLabel: string
  playtimeText: string
  playtimeCaption: string
  hostPlaytimeText: string | null
  hostPlaytimeCaption: string
  rings: RingModel[]
  kills: KillModel[]
  killsCaption: string
  killTotalText: string
  achievementsUnlocked: number
  achievementsTotal: number
  achievementsCaption: string
  chips: ChipModel[]
  footer: string
  privacyNote: string
  score: number
  scoreCaption: string
}

const RING_COLORS = ["#d8b26a", "#79e0d2", "#efcb8b", "#d8b26a", "#79e0d2", "#8fb8d8"]

export function formatDuration(sec: number, locale: string): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (locale === "zh-CN") return h > 0 ? h + " 小时 " + m + " 分" : m + " 分"
  if (locale === "ja") return h > 0 ? h + " 時間 " + m + " 分" : m + " 分"
  return h > 0 ? h + "h " + m + "m" : m + "m"
}

export function buildCardModel(report: Report, labels: CardLabels): CardModel {
  const raw = [
    { id: "shrines", label: labels.ringShrines, m: report.progress.shrines },
    { id: "towers", label: labels.ringTowers, m: report.progress.towers },
    { id: "beasts", label: labels.ringBeasts, m: report.progress.beasts },
    { id: "koroks", label: labels.ringKoroks, m: report.progress.koroks },
    { id: "locations", label: labels.ringLocations, m: report.progress.locations },
    { id: "compendium", label: labels.ringCompendium, m: report.progress.compendium }
  ]
  const rings: RingModel[] = raw.map((r, i) => ({
    id: r.id,
    label: r.label,
    have: r.m.have,
    total: r.m.total,
    pct: r.m.total > 0 ? Math.min(1, r.m.have / r.m.total) : 0,
    color: RING_COLORS[i % RING_COLORS.length]
  }))

  const topKills = report.kills.kinds.slice(0, 4)
  const maxKill = topKills.length > 0 ? topKills[0].n : 1
  const kills: KillModel[] = topKills.map((k) => ({
    slug: k.slug,
    label: labels.killName(k),
    n: k.n,
    pct: maxKill > 0 ? k.n / maxKill : 0,
    icon: labels.killIcon ? labels.killIcon(k.slug) : null
  }))

  const unlocked = report.achievements.filter((a) => a.unlocked).length
  const chips: ChipModel[] = [
    { label: labels.chipHearts, value: String(report.player.hearts) },
    { label: labels.chipStamina, value: String(Math.round(report.player.stamina * 100) / 100) },
    { label: labels.chipRupees, value: String(report.player.rupees) },
    { label: labels.chipWeapons, value: String(report.progress.weapons.have) }
  ]

  return {
    title: labels.title,
    subtitle: labels.subtitle,
    versionLabel: report.source.versionLabel,
    slotLabel: labels.slot + " " + (report.slot + 1),
    playtimeText: formatDuration(report.playtimeSec, report.locale),
    playtimeCaption: labels.playtime,
    hostPlaytimeText: report.hostPlaytimeSec ? formatDuration(report.hostPlaytimeSec, report.locale) : null,
    hostPlaytimeCaption: labels.hostPlaytime,
    rings,
    kills,
    killsCaption: labels.kills,
    killTotalText: labels.killTotal.replace("{n}", String(report.kills.total)),
    achievementsUnlocked: unlocked,
    achievementsTotal: report.achievements.length,
    achievementsCaption: labels.achievements,
    chips,
    footer: labels.footer,
    privacyNote: labels.noUpload,
    score: report.consistency.score,
    scoreCaption: labels.consistency
  }
}
