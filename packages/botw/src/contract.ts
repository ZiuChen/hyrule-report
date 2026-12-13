import type { ParsedSave } from "@hyrule-report/core"

export type Locale = "en" | "zh-CN" | "ja"

export type SourceKind = "mng" | "icloud" | "cemu" | "yuzu" | "directory" | "file"

export interface SaveSlotInput {
  slot: number
  gameData: Uint8Array
  captionSaved?: Uint8Array
  captionJpg?: Uint8Array
  mtime: number | null
}

export interface SaveFolder {
  kind: SourceKind
  uid: string | null
  device: string | null
  hostPlaytimeSec: number | null
  slots: SaveSlotInput[]
}

export interface SlotSummary {
  slot: number
  playtimeSec: number
  mtime: number | null
  hearts: number
  shrines: number
}

export interface KillCount {
  slug: string
  family: string
  element: string | null
  rank: string | null
  n: number
}

export interface ProgressMetric { have: number; total: number }

export interface PrivacyRisk {
  id: string
  level: "low" | "medium" | "high"
  params?: Record<string, string | number>
}

export interface Achievement { id: string; unlocked: boolean; progress: number }

export interface Report {
  schema: 1
  game: "botw"
  locale: Locale
  source: {
    kind: SourceKind
    uid: string | null
    device: string | null
    version: number
    versionLabel: string
    versionKnown: boolean
    size: number
    warnings: string[]
    header: { records: number; keys: number }
  }
  slot: number
  playtimeSec: number
  hostPlaytimeSec: number | null
  saveMtime: number | null
  player: { hearts: number; hp: number; stamina: number; rupees: number }
  position: { x: number; y: number; z: number; map: string | null; mapType: string | null } | null
  progress: {
    shrines: ProgressMetric
    towers: ProgressMetric
    beasts: ProgressMetric
    koroks: ProgressMetric
    locations: ProgressMetric
    compendium: ProgressMetric
    armor: ProgressMetric
    weapons: ProgressMetric
    items: ProgressMetric
  }
  /** 0 = not entered, 1 = entered only, 2 = cleared. Same order as TABLES.dungeons. */
  shrineStates: number[]
  compendium: {
    total: number
    registered: number
    /** One flag per entry of TABLES.compendium, same order. */
    flags: boolean[]
    byCategory: Record<string, { have: number; total: number }>
  }
  kills: {
    total: number
    /** everything, bosses included */
    kinds: KillCount[]
    /** field monsters only */
    normal: KillCount[]
    normalTotal: number
    bosses: KillCount[]
    bossTotal: number
  }
  grade: { score: number; letter: string; next: string | null; nextAt: number | null }
  achievements: Achievement[]
  privacy: { risks: PrivacyRisk[] }
  slots: SlotSummary[]
  meta: { parsedAt: number; toolVersion: string; tablesBuiltAt: string }
}

export interface BuildOptions {
  locale?: Locale
  parsedAt?: number
  toolVersion?: string
  /** Pre-parsed saves, indexed by slot. Lets the caller avoid parsing twice. */
  parsed?: Map<number, ParsedSave>
}
