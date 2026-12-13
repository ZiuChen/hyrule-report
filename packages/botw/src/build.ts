import {
  asBool, asFloats, asInt, asString, asUint, chunkFixed, crc32, parseGameData,
  type GamedataTable, type ParsedSave
} from "@hyrule-report/core"
import tablesRaw from "./gen/tables.json"
import { ACHIEVEMENTS, type AchievementInput } from "./achievements.js"
import { scanPrivacy } from "./privacy.js"
import { computeGrade } from "./grade.js"
import type {
  BuildOptions, KillCount, Locale, ProgressMetric, Report, SaveFolder, SlotSummary,
} from "./contract.js"

export const TOOL_VERSION = "0.1.0"

export interface Tables {
  builtAt: string
  compendium: { actor: string; category: string }[]
  enemies: { key: string; slug: string; family: string; element: string | null; rank: string | null }[]
  legacyEnemies: { key: string; slug: string }[]
  armor: { key: string; id: string; part: string }[]
  dungeons: { key: string; index: number }[]
  towers: string[]
  beasts: string[]
  locations: string[]
  weaponKeys: string[]
  itemKeys: string[]
  counts: { npcTalk: number; minigames: number; weapons: number; items: number }
}

export const TABLES = tablesRaw as unknown as Tables

export const KOROK_TOTAL = 900
export const COMPENDIUM_TOTAL = TABLES.compendium.length
/** 120 base + 16 DLC = 136. Dungeon136 exists as a flag but the game gives it no shrine name. */
export const SHRINE_DUNGEONS = TABLES.dungeons.filter((d) => d.index <= 135)
export const SHRINE_TOTAL = SHRINE_DUNGEONS.length

const hashes = new Map<string, number>()
function h(name: string): number {
  let v = hashes.get(name)
  if (v === undefined) {
    v = crc32(name)
    hashes.set(name, v)
  }
  return v
}

const num = (t: GamedataTable, name: string): number => asUint(t.get(h(name))) ?? 0
const flag = (t: GamedataTable, name: string): boolean => asBool(t.get(h(name)))
const metric = (have: number, total: number): ProgressMetric => ({ have, total })

function countFlags(t: GamedataTable, names: string[]): number {
  let n = 0
  for (const name of names) if (flag(t, name)) n++
  return n
}

function hasJpegEnd(bytes: Uint8Array | undefined): boolean {
  if (!bytes || bytes.length < 4) return false
  return bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9
}

/** Field bosses with a health bar: Hinox, Stalnox, Talus, Molduga, Molduking. */
export const BOSS_FAMILIES = new Set(["Giant", "Golem", "Sandworm", "SandwormR"])

function readKills(t: GamedataTable): {
  total: number
  kinds: KillCount[]
  normal: KillCount[]
  normalTotal: number
  bosses: KillCount[]
  bossTotal: number
} {
  const kinds: KillCount[] = []
  /** Sum of capped per-species counters: a lower bound, never the real total. */
  let total = 0
  const push = (slug: string, n: number, family: string, element: string | null, rank: string | null) => {
    if (n <= 0) return
    kinds.push({ slug, n, family, element, rank })
    total += n
  }
  for (const e of TABLES.enemies) push(e.slug, num(t, e.key), e.family, e.element, e.rank)
  for (const e of TABLES.legacyEnemies) push(e.slug, num(t, e.key), e.slug, null, null)
  kinds.sort((a, b) => b.n - a.n)
  const bosses = kinds.filter((k) => BOSS_FAMILIES.has(k.family))
  const bossTotal = bosses.reduce((sum, k) => sum + k.n, 0)
  const normal = kinds.filter((k) => !BOSS_FAMILIES.has(k.family))
  const normalTotal = normal.reduce((sum, k) => sum + k.n, 0)
  return { total, kinds, normal, normalTotal, bosses, bossTotal }
}

export function buildReport(folder: SaveFolder, opts: BuildOptions = {}): Report {
  const locale: Locale = opts.locale ?? "en"
  if (folder.slots.length === 0) throw new Error("no save slots found")

  const parsed = new Map<number, ParsedSave>()
  for (const slot of folder.slots) {
    const cached = opts.parsed?.get(slot.slot)
    parsed.set(slot.slot, cached ?? parseGameData(slot.gameData))
  }

  const summaries: SlotSummary[] = folder.slots.map((slot) => {
    const p = parsed.get(slot.slot)!
    const t = p.table
    return {
      slot: slot.slot,
      playtimeSec: num(t, "PlayReport_PlayTime"),
      mtime: slot.mtime,
      hearts: Math.floor(num(t, "MaxHartValue") / 4),
      shrines: countFlags(t, SHRINE_DUNGEONS.map((d) => d.key))
    }
  })
  const best = summaries.reduce((a, b) => (b.playtimeSec > a.playtimeSec ? b : a), summaries[0])
  const slotInput = folder.slots.find((s) => s.slot === best.slot)!
  const save = parsed.get(best.slot)!
  const t = save.table

  const playtimeSec = num(t, "PlayReport_PlayTime")
  /** MaxHartValue / CurrentHart are quarter-hearts (4 per heart). */
  const maxHartQuarter = num(t, "MaxHartValue")
  const hearts = Math.floor(maxHartQuarter / 4)
  const hp = num(t, "CurrentHart") / 4
  /** Stamina is a float; 1000 ~= one wheel. */
  const stamina = Math.round((asFloats(t.get(h("StaminaMax")), 1)?.[0] ?? 0) / 10) / 100
  const rupees = num(t, "CurrentRupee")

  const posFloats = asFloats(t.get(h("PlayerSavePos")), 3)
  const position =
    posFloats && posFloats.every((v) => Number.isFinite(v) && Math.abs(v) < 100000)
      ? {
          x: posFloats[0], y: posFloats[1], z: posFloats[2],
          map: asString(t.get(h("PlayerSavePosMapName"))) ?? null,
          mapType: asString(t.get(h("PlayerSavePosMapType"))) ?? null
        }
      : null

  const inventory = chunkFixed(t.get(h("PorchItem")), 16)

  const shrineStates: number[] = SHRINE_DUNGEONS.map((d) => {
    if (flag(t, d.key)) return 2
    if (flag(t, d.key.replace("Clear_", "Enter_"))) return 1
    return 0
  })
  const shrinesCleared = shrineStates.filter((s) => s === 2).length
  const shrinesEntered = countFlags(t, SHRINE_DUNGEONS.map((d) => d.key.replace("Clear_", "Enter_")))
  const towers = countFlags(t, TABLES.towers)
  const beasts = countFlags(t, TABLES.beasts)
  const locations = countFlags(t, TABLES.locations)
  const koroks = num(t, "HiddenKorok_Number")

  const byCategory: Record<string, { have: number; total: number }> = {}
  const compendiumFlags: boolean[] = []
  let compendiumRegistered = 0
  for (const entry of TABLES.compendium) {
    const bucket = (byCategory[entry.category] ??= { have: 0, total: 0 })
    bucket.total++
    const registered = flag(t, "IsRegisteredPictureBook_" + entry.actor)
    compendiumFlags.push(registered)
    if (registered) {
      bucket.have++
      compendiumRegistered++
    }
  }
  const armor = countFlags(t, TABLES.armor.map((a) => a.key))
  const weaponsOwned = countFlags(t, TABLES.weaponKeys)
  const itemsOwned = countFlags(t, TABLES.itemKeys)

  const kills = readKills(t)

  const progress = {
    shrines: metric(shrinesCleared, SHRINE_TOTAL),
    towers: metric(towers, TABLES.towers.length),
    beasts: metric(beasts, TABLES.beasts.length),
    koroks: metric(koroks, KOROK_TOTAL),
    locations: metric(locations, TABLES.locations.length),
    compendium: metric(compendiumRegistered, COMPENDIUM_TOTAL),
    armor: metric(armor, TABLES.armor.length),
    weapons: metric(weaponsOwned, TABLES.weaponKeys.length),
    items: metric(itemsOwned, TABLES.itemKeys.length)
  }

  const captionJpg = slotInput.captionJpg
  const privacy = scanPrivacy({
    folder,
    hasPosition: position !== null,
    hasCaption: !!captionJpg && captionJpg.length > 0,
    captionTruncated: !!captionJpg && captionJpg.length > 0 && !hasJpegEnd(captionJpg),
    mtime: slotInput.mtime
  })


  const rings = [progress.shrines, progress.towers, progress.beasts, progress.koroks, progress.locations, progress.compendium]
  const allRingsFull = rings.every((r) => r.total > 0 && r.have >= r.total)

  const achievementInput: AchievementInput = {
    playtimeSec,
    towers: progress.towers.have,
    shrines: progress.shrines.have,
    beasts: progress.beasts.have,
    koroks: progress.koroks.have,
    compendium: progress.compendium.have,
    armor: progress.armor.have,
    kills: kills.total,
    killKinds: kills.kinds.length,
    locations: progress.locations.have,
    rupees,
    hearts,
    privacyHighRisk: privacy.filter((r) => r.level === "high").length,
    allRingsFull
  }
  const achievements = ACHIEVEMENTS.map((a) => ({
    id: a.id,
    unlocked: a.check(achievementInput),
    progress: Math.round(a.progress(achievementInput) * 1000) / 1000
  }))

  const grade = computeGrade({
    playtimeSec,
    shrines: progress.shrines.have,
    towers: progress.towers.have,
    beasts: progress.beasts.have,
    koroks: progress.koroks.have,
    locations: progress.locations.have,
    compendium: progress.compendium.have,
    kills: kills.total,
    achievementsUnlocked: achievements.filter((a) => a.unlocked).length,
    achievementsTotal: achievements.length
  })

  return {
    schema: 1,
    game: "botw",
    locale,
    source: {
      kind: folder.kind,
      uid: folder.uid,
      device: folder.device,
      version: save.version,
      versionLabel: save.versionLabel,
      versionKnown: save.versionKnown,
      size: save.size,
      warnings: save.warnings,
      header: { records: save.records, keys: save.keys }
    },
    slot: best.slot,
    playtimeSec,
    // the launcher counts wall-clock time; a lower value just means the file is stale
    hostPlaytimeSec: folder.hostPlaytimeSec !== null && folder.hostPlaytimeSec > playtimeSec ? folder.hostPlaytimeSec : null,
    saveMtime: slotInput.mtime,
    player: { hearts, hp, stamina, rupees },
    position,
    progress,
    shrineStates,
    compendium: { total: COMPENDIUM_TOTAL, registered: compendiumRegistered, flags: compendiumFlags, byCategory },
    kills,
    grade,
    achievements,
    privacy: { risks: privacy },
    slots: summaries,
    meta: {
      parsedAt: opts.parsedAt ?? Date.now(),
      toolVersion: opts.toolVersion ?? TOOL_VERSION,
      tablesBuiltAt: TABLES.builtAt
    }
  }
}
