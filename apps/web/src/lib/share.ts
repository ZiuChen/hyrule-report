import { KOROK_TOTAL, SHRINE_TOTAL, TABLES, killDisplayName } from "@hyrule-report/botw"
import { formatDuration, mergeKills, type CardModel, type CardLabels } from "@hyrule-report/card"
import { enemyIcon } from "@/lib/icons"

export interface SharePayload {
  v: string
  s: number
  p: number
  h: number
  st: number
  r: number
  w: number
  k: number
  sh: number
  t: number
  b: number
  ko: number
  l: number
  c: number
  /** top kills: [slug, count] */
  tk?: [string, number][]
  /** top boss kills: [slug, count] */
  tb?: [string, number][]
  /** grade letter */
  g?: string
}

const TOTALS = {
  sh: SHRINE_TOTAL,
  t: TABLES.towers.length,
  b: TABLES.beasts.length,
  ko: KOROK_TOTAL,
  l: TABLES.locations.length,
  c: TABLES.compendium.length
}

export function encodeShare(p: SharePayload): string {
  const json = JSON.stringify(p)
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export function decodeShare(raw: string): SharePayload | null {
  try {
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/")
    const json = decodeURIComponent(escape(atob(b64)))
    const p = JSON.parse(json) as SharePayload
    if (typeof p.p !== "number" || typeof p.sh !== "number") return null
    return p
  } catch {
    return null
  }
}

interface Species { family: string; element: string | null; rank: string | null }

function speciesOf(slug: string): Species {
  const found = TABLES.enemies.find((e) => e.slug === slug)
  if (found) return { family: found.family, element: found.element, rank: found.rank }
  return { family: slug.split("_")[0] ?? slug, element: null, rank: null }
}

/** A shared summary only carries numbers, so the card is rebuilt from them. */
export function modelFromShare(p: SharePayload, labels: CardLabels, locale: string, url: string, qr: boolean[][] | null): CardModel {
  const ring = (id: string, label: string, have: number, total: number, color: string) => ({
    id, label, have, total, pct: total > 0 ? Math.min(1, have / total) : 0, color
  })

  const build = (pairs: [string, number][]) => {
    const max = pairs.length > 0 ? pairs[0][1] : 1
    return pairs.slice(0, 4).map(([slug, n]) => {
      const species = speciesOf(slug)
      return {
        slug,
        label: killDisplayName({ ...species, slug }, locale as never),
        n,
        pct: max > 0 ? n / max : 0,
        icon: enemyIcon(slug)
      }
    })
  }
  const kills = build(p.tk ?? [])
  const bossKills = mergeKills(build(p.tb ?? []))

  return {
    title: labels.title,
    subtitle: labels.subtitle,
    versionLabel: p.v,
    slotLabel: labels.slot + " " + p.s,
    playtimeText: formatDuration(p.p, locale),
    playtimeCaption: labels.playtime,
    hostPlaytimeText: null,
    hostPlaytimeCaption: labels.hostPlaytime,
    rings: [
      ring("shrines", labels.ringShrines, p.sh, TOTALS.sh, "#d8b26a"),
      ring("towers", labels.ringTowers, p.t, TOTALS.t, "#79e0d2"),
      ring("beasts", labels.ringBeasts, p.b, TOTALS.b, "#efcb8b"),
      ring("koroks", labels.ringKoroks, p.ko, TOTALS.ko, "#d8b26a"),
      ring("locations", labels.ringLocations, p.l, TOTALS.l, "#79e0d2"),
      ring("compendium", labels.ringCompendium, p.c, TOTALS.c, "#8fb8d8")
    ],
    kills,
    killsCaption: labels.kills,
    killTotalText: labels.killTotal.replace("{n}", String(p.k)),
    bossKills,
    bossCaption: labels.bosses,
    bossTotalText: labels.killTotal.replace("{n}", String(p.tb ? p.tb.reduce((s, x) => s + x[1], 0) : 0)),
    gradeLetter: p.g ?? "-",
    achievementsUnlocked: 0,
    achievementsTotal: 0,
    achievementsCaption: labels.achievements,
    hearts: p.h,
    stamina: p.st,
    rupees: p.r,
    url,
    qr,
    footer: labels.footer,
    privacyNote: labels.noUpload
  }
}