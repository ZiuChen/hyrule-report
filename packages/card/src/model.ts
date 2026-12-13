import type { Report } from "@hyrule-report/botw"

export interface RingModel { id: string; label: string; have: number; total: number; pct: number; color: string }
export interface KillModel { slug: string; label: string; n: number; pct: number; icon: string | null }

export interface CardLabels {
  title: string
  subtitle: string
  playtime: string
  hostPlaytime: string
  kills: string
  killTotal: string
  bosses: string
  grade: string
  achievements: string
  tagline: string
  slot: string
  footer: string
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
  /** max hearts, drawn as pixel hearts top-left */
  hearts: number
  /** stamina wheels (1 = base wheel) */
  stamina: number
  rupees: number
  rings: RingModel[]
  kills: KillModel[]
  killsCaption: string
  killTotalText: string
  bossKills: KillModel[]
  bossCaption: string
  bossTotalText: string
  gradeLetter: string
  achievementsUnlocked: number
  achievementsTotal: number
  achievementsCaption: string
  /** project link, bottom-left */
  url: string
  /** QR modules for the same link, bottom-right (true = dark) */
  qr: boolean[][] | null
  footer: string
  tagline: string
}

/** Collapse variants that share a display name (e.g. two Talus entries). */
export function mergeKills(list: KillModel[]): KillModel[] {
  const merged = new Map<string, KillModel>()
  for (const k of list) {
    const found = merged.get(k.label)
    if (found) {
      found.n += k.n
      found.icon = found.icon ?? k.icon
    } else {
      merged.set(k.label, { ...k })
    }
  }
  const out = [...merged.values()].sort((a, b) => b.n - a.n)
  const max = out.length > 0 ? out[0].n : 1
  for (const k of out) k.pct = max > 0 ? k.n / max : 0
  return out
}

/** The game stores at most 10 defeats per species, so a "10" means "10 or more". */
export const KILL_CAP = 10
export function formatKillCount(n: number): string {
  return n >= KILL_CAP ? KILL_CAP + "+" : String(n)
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

  const topKills = report.kills.normal.slice(0, 4)
  const maxKill = topKills.length > 0 ? topKills[0].n : 1
  const kills: KillModel[] = topKills.map((k) => ({
    slug: k.slug,
    label: labels.killName(k),
    n: k.n,
    pct: maxKill > 0 ? k.n / maxKill : 0,
    icon: labels.killIcon ? labels.killIcon(k.slug) : null
  }))

  const bossKills: KillModel[] = mergeKills(
    report.kills.bosses.map((k) => ({
      slug: k.slug,
      label: labels.killName(k),
      n: k.n,
      pct: 0,
      icon: labels.killIcon ? labels.killIcon(k.slug) : null
    }))
  ).slice(0, 4)

  return {
    title: labels.title,
    subtitle: labels.subtitle,
    versionLabel: report.source.versionLabel,
    slotLabel: labels.slot + " " + (report.slot + 1),
    playtimeText: formatDuration(report.playtimeSec, report.locale),
    playtimeCaption: labels.playtime,
    hostPlaytimeText: report.hostPlaytimeSec ? formatDuration(report.hostPlaytimeSec, report.locale) : null,
    hostPlaytimeCaption: labels.hostPlaytime,
    hearts: report.player.hearts,
    stamina: report.player.stamina,
    rupees: report.player.rupees,
    rings,
    kills,
    killsCaption: labels.kills,
    killTotalText: labels.killTotal.replace("{n}", String(report.kills.normal.length)),
    bossKills,
    bossCaption: labels.bosses,
    bossTotalText: labels.killTotal.replace("{n}", String(report.kills.bosses.length)),
    gradeLetter: report.grade.letter,
    achievementsUnlocked: report.achievements.filter((a) => a.unlocked).length,
    achievementsTotal: report.achievements.length,
    achievementsCaption: labels.achievements,
    url: "",
    qr: null,
    footer: labels.footer,
    tagline: labels.tagline
  }
}