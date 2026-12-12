import type { ConsistencyIssue, ProgressMetric } from "./contract.js"

export interface ConsistencyInput {
  playtimeSec: number
  /** Max hearts in quarter-heart units. */
  heartQuarter: number
  shrines: ProgressMetric
  beasts: ProgressMetric
  koroks: ProgressMetric
  locations: ProgressMetric
  rupees: number
  killsTotal: number
  versionKnown: boolean
  sizeWarning: boolean
  inventoryEmpty: boolean
}

/** Only hard contradictions — things that cannot be true at the same time. */
export function checkConsistency(i: ConsistencyInput): { score: number; issues: ConsistencyIssue[] } {
  const issues: ConsistencyIssue[] = []
  const push = (id: string, severity: 1 | 2 | 3, params?: Record<string, string | number>) =>
    issues.push({ id, severity, ...(params ? { params } : {}) })

  if (i.playtimeSec === 0 && (i.shrines.have > 0 || i.locations.have > 0)) {
    push("playtime-zero", 3)
  }
  if (i.shrines.have >= 120 && i.playtimeSec < 7200) {
    push("shrines-fast", 3, { shrines: i.shrines.have, hours: Math.round(i.playtimeSec / 360) / 10 })
  }
  const heartCeiling = (3 + Math.floor(i.shrines.have / 4) + i.beasts.have) * 4
  if (i.heartQuarter > heartCeiling && i.heartQuarter > 16) {
    push("hearts-over", 3, { hearts: i.heartQuarter / 4, ceiling: heartCeiling / 4 })
  }
  if (i.killsTotal > 0 && i.playtimeSec > 0 && i.killsTotal > i.playtimeSec / 2) {
    push("kill-rate", 2, { rate: Math.round((i.killsTotal / i.playtimeSec) * 1000) / 1000 })
  }
  if (i.rupees >= 10000 && i.locations.have <= 5) {
    push("rich-early", 1, { rupees: i.rupees, locations: i.locations.have })
  }
  if (i.koroks.have > i.koroks.total) {
    push("korok-overflow", 2, { have: i.koroks.have, total: i.koroks.total })
  }
  if (!i.versionKnown) push("version-unknown", 1)
  if (i.sizeWarning) push("size-mismatch", 2)
  if (i.inventoryEmpty) push("inventory-empty", 2)

  const penalty = issues.reduce((sum, x) => sum + x.severity * 8, 0)
  const score = Math.max(0, Math.min(100, 100 - penalty))
  return { score, issues }
}
