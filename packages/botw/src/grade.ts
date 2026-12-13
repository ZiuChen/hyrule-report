/**
 * Our own composite grade — the game has no such thing. Weighted, then curved
 * with sqrt so early progress is not punished as hard as a linear score would.
 */
export interface GradeInput {
  playtimeSec: number
  shrines: number
  towers: number
  beasts: number
  koroks: number
  locations: number
  compendium: number
  kills: number
  achievementsUnlocked: number
  achievementsTotal: number
}

export interface Grade {
  score: number
  letter: string
  next: string | null
  nextAt: number | null
}

/** 100h of play and 1200 kills count as "complete" for grading purposes. */
const FULL_PLAYTIME = 100 * 3600
const FULL_KILLS = 1200

const WEIGHTS = {
  shrines: 18,
  beasts: 12,
  towers: 8,
  koroks: 10,
  locations: 6,
  compendium: 6,
  playtime: 20,
  kills: 10,
  achievements: 10
}

const THRESHOLDS: { letter: string; at: number }[] = [
  { letter: "S+", at: 92 },
  { letter: "S", at: 84 },
  { letter: "A+", at: 74 },
  { letter: "A", at: 64 },
  { letter: "B+", at: 52 },
  { letter: "B", at: 40 },
  { letter: "C+", at: 26 },
  { letter: "C", at: 0 }
]

const clamp01 = (x: number): number => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0)
const curve = (have: number, total: number): number => Math.sqrt(clamp01(total > 0 ? have / total : 0))

export function letterFor(score: number): string {
  for (const t of THRESHOLDS) if (score >= t.at) return t.letter
  return "C"
}

export function computeGrade(i: GradeInput): Grade {
  const score =
    curve(i.shrines, 136) * WEIGHTS.shrines +
    curve(i.beasts, 4) * WEIGHTS.beasts +
    curve(i.towers, 15) * WEIGHTS.towers +
    curve(i.koroks, 900) * WEIGHTS.koroks +
    curve(i.locations, 322) * WEIGHTS.locations +
    curve(i.compendium, 394) * WEIGHTS.compendium +
    curve(i.playtimeSec, FULL_PLAYTIME) * WEIGHTS.playtime +
    curve(i.kills, FULL_KILLS) * WEIGHTS.kills +
    curve(i.achievementsUnlocked, Math.max(1, i.achievementsTotal)) * WEIGHTS.achievements

  const rounded = Math.round(score * 10) / 10
  const letter = letterFor(rounded)
  const idx = THRESHOLDS.findIndex((t) => t.letter === letter)
  const next = idx > 0 ? THRESHOLDS[idx - 1] : null
  return { score: rounded, letter, next: next ? next.letter : null, nextAt: next ? next.at : null }
}
