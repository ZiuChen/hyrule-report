import type { Locale } from "./contract.js"

export interface AchievementInput {
  playtimeSec: number
  towers: number
  shrines: number
  beasts: number
  koroks: number
  compendium: number
  armor: number
  kills: number
  killKinds: number
  locations: number
  rupees: number
  hearts: number
  privacyHighRisk: number
  allRingsFull: boolean
}

export interface AchievementDef {
  id: string
  check: (r: AchievementInput) => boolean
  /** 0..1, used for the little progress bar on locked badges. */
  progress: (r: AchievementInput) => number
}

function ratio(have: number, need: number): number {
  if (need <= 0) return 1
  return Math.max(0, Math.min(1, have / need))
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-steps", check: (r) => r.playtimeSec > 0, progress: (r) => ratio(r.playtimeSec, 1) },
  { id: "one-hour", check: (r) => r.playtimeSec >= 3600, progress: (r) => ratio(r.playtimeSec, 3600) },
  { id: "ten-hours", check: (r) => r.playtimeSec >= 36000, progress: (r) => ratio(r.playtimeSec, 36000) },
  { id: "hundred-hours", check: (r) => r.playtimeSec >= 360000, progress: (r) => ratio(r.playtimeSec, 360000) },
  { id: "tower-awake", check: (r) => r.towers >= 1, progress: (r) => ratio(r.towers, 1) },
  { id: "all-towers", check: (r) => r.towers >= 15, progress: (r) => ratio(r.towers, 15) },
  { id: "ten-shrines", check: (r) => r.shrines >= 10, progress: (r) => ratio(r.shrines, 10) },
  { id: "half-shrines", check: (r) => r.shrines >= 60, progress: (r) => ratio(r.shrines, 60) },
  { id: "all-shrines", check: (r) => r.shrines >= 120, progress: (r) => ratio(r.shrines, 120) },
  { id: "four-beasts", check: (r) => r.beasts >= 4, progress: (r) => ratio(r.beasts, 4) },
  { id: "korok-100", check: (r) => r.koroks >= 100, progress: (r) => ratio(r.koroks, 100) },
  { id: "korok-900", check: (r) => r.koroks >= 900, progress: (r) => ratio(r.koroks, 900) },
  { id: "compendium-100", check: (r) => r.compendium >= 100, progress: (r) => ratio(r.compendium, 100) },
  { id: "compendium-full", check: (r) => r.compendium >= 394, progress: (r) => ratio(r.compendium, 394) },
  { id: "armorer", check: (r) => r.armor >= 30, progress: (r) => ratio(r.armor, 30) },
  { id: "slayer-100", check: (r) => r.kills >= 100, progress: (r) => ratio(r.kills, 100) },
  { id: "slayer-1000", check: (r) => r.kills >= 1000, progress: (r) => ratio(r.kills, 1000) },
  { id: "naturalist", check: (r) => r.killKinds >= 30, progress: (r) => ratio(r.killKinds, 30) },
  { id: "traveller", check: (r) => r.locations >= 100, progress: (r) => ratio(r.locations, 100) },
  { id: "rich", check: (r) => r.rupees >= 10000, progress: (r) => ratio(r.rupees, 10000) },
  { id: "full-hearts", check: (r) => r.hearts >= 30, progress: (r) => ratio(r.hearts, 30) },
  { id: "perfectionist", check: (r) => r.allRingsFull, progress: (r) => (r.allRingsFull ? 1 : 0) },
  { id: "clean-record", check: (r) => r.privacyHighRisk === 0, progress: (r) => (r.privacyHighRisk === 0 ? 1 : 0) }
]

export const ACHIEVEMENT_LOCALES: Record<string, Record<Locale, string>> = {
  "first-steps": { en: "First Steps", "zh-CN": "初次踏入", ja: "はじめの一歩" },
  "one-hour": { en: "One Hour In", "zh-CN": "一小时", ja: "1時間" },
  "ten-hours": { en: "Ten Hours In", "zh-CN": "十小时", ja: "10時間" },
  "hundred-hours": { en: "A Hundred Hours", "zh-CN": "一百小时", ja: "100時間" },
  "tower-awake": { en: "Sheikah Tower Online", "zh-CN": "希卡塔唤醒", ja: "シーカータワー起動" },
  "all-towers": { en: "Skyline", "zh-CN": "塔之全图", ja: "全タワー制覇" },
  "ten-shrines": { en: "Ten Trials", "zh-CN": "十座试炼", ja: "試練10" },
  "half-shrines": { en: "Halfway Monk", "zh-CN": "半百僧侣", ja: "僧侶の道半ば" },
  "all-shrines": { en: "Monk of Monks", "zh-CN": "百二僧侣", ja: "120の試練" },
  "four-beasts": { en: "Four Divine Beasts", "zh-CN": "四神兽", ja: "四神獣" },
  "korok-100": { en: "Hundred Seeds", "zh-CN": "百颗种子", ja: "コログ100" },
  "korok-900": { en: "Every Last One", "zh-CN": "九百全收", ja: "コログ900" },
  "compendium-100": { en: "Field Researcher", "zh-CN": "野外研究员", ja: "野外研究員" },
  "compendium-full": { en: "Complete Compendium", "zh-CN": "图鉴全齐", ja: "図鑑コンプ" },
  armorer: { en: "Wardrobe", "zh-CN": "衣柜", ja: "ワードローブ" },
  "slayer-100": { en: "Slayer", "zh-CN": "讨伐者", ja: "討伐者" },
  "slayer-1000": { en: "Butcher", "zh-CN": "千斩", ja: "千斬り" },
  naturalist: { en: "Naturalist", "zh-CN": "怪物分类学家", ja: "魔物研究家" },
  traveller: { en: "Traveller", "zh-CN": "旅行者", ja: "旅人" },
  rich: { en: "Well Off", "zh-CN": "富甲一方", ja: "大金持ち" },
  "full-hearts": { en: "Full Hearts", "zh-CN": "满心", ja: "ハート全快" },
  perfectionist: { en: "Perfectionist", "zh-CN": "完美主义", ja: "完璧主義" },
  "clean-record": { en: "Clean Record", "zh-CN": "清白记录", ja: "きれいな記録" }
}
