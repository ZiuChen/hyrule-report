import fs from "node:fs"
import path from "node:path"
import { createCanvas, GlobalFonts } from "@napi-rs/canvas"
import { buildReport, killDisplayName, type SaveFolder, type SaveSlotInput } from "../packages/botw/src/index.js"
import { buildCardModel, renderCard, CARD_WIDTH, CARD_HEIGHT, type CardLabels } from "../packages/card/src/index.js"

const base = process.env.SAVE_DIR ?? ""
const out = process.env.OUT ?? "/tmp/hyrule-card.png"
const locale = (process.env.LOCALE ?? "zh-CN") as "en" | "zh-CN" | "ja"

for (const f of ["/System/Library/Fonts/PingFang.ttc", "/System/Library/Fonts/Helvetica.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc"]) {
  try { if (fs.existsSync(f)) GlobalFonts.registerFromPath(f) } catch { /* ignore */ }
}

const slots: SaveSlotInput[] = []
for (const name of fs.readdirSync(base)) {
  const dir = path.join(base, name)
  if (!/^\d+$/.test(name) || !fs.statSync(dir).isDirectory()) continue
  const file = path.join(dir, "game_data.sav")
  if (!fs.existsSync(file)) continue
  const jpg = path.join(dir, "caption.jpg")
  slots.push({ slot: Number(name), gameData: new Uint8Array(fs.readFileSync(file)), captionJpg: fs.existsSync(jpg) ? new Uint8Array(fs.readFileSync(jpg)) : undefined, mtime: fs.statSync(file).mtimeMs })
}

const folder: SaveFolder = { kind: "icloud", uid: "38ab53c456c07779f2a0de59fe6ec77c", device: "ziudemac-mini.local", hostPlaytimeSec: 43876.705556791974, slots }
const report = buildReport(folder, { locale })

const T: Record<string, Record<string, string>> = {
  "zh-CN": {
    title: "HYRULE REPORT", subtitle: "旷野之息 · 存档体检", playtime: "游玩时长", hostPlaytime: "宿主记录",
    kills: "击杀榜", killTotal: "合计 {n}", achievements: "成就", consistency: "数据一致性", noUpload: "本地解析 · 零上传",
    slot: "档位", footer: "hyrule-report", chipHearts: "红心", chipStamina: "精力", chipRupees: "卢比", chipWeapons: "武器",
    ringShrines: "神庙", ringTowers: "塔", ringBeasts: "神兽", ringKoroks: "呀哈哈", ringLocations: "地点", ringCompendium: "图鉴"
  },
  en: {
    title: "HYRULE REPORT", subtitle: "Breath of the Wild · save report", playtime: "Play time", hostPlaytime: "Launcher time",
    kills: "Kill board", killTotal: "{n} total", achievements: "Achievements", consistency: "Consistency", noUpload: "Parsed locally · no upload",
    slot: "Slot", footer: "hyrule-report", chipHearts: "Hearts", chipStamina: "Stamina", chipRupees: "Rupees", chipWeapons: "Weapons",
    ringShrines: "Shrines", ringTowers: "Towers", ringBeasts: "Beasts", ringKoroks: "Koroks", ringLocations: "Places", ringCompendium: "Compendium"
  },
  ja: {
    title: "HYRULE REPORT", subtitle: "ブレス オブ ザ ワイルド · セーブ診断", playtime: "プレイ時間", hostPlaytime: "ランチャー記録",
    kills: "討伐ランキング", killTotal: "合計 {n}", achievements: "実績", consistency: "データ整合性", noUpload: "ローカル解析 · 送信なし",
    slot: "スロット", footer: "hyrule-report", chipHearts: "ハート", chipStamina: "スタミナ", chipRupees: "ルピー", chipWeapons: "武器",
    ringShrines: "試練", ringTowers: "タワー", ringBeasts: "神獣", ringKoroks: "コログ", ringLocations: "地名", ringCompendium: "図鑑"
  }
}
const tr = T[locale] ?? T["en"]

const labels: CardLabels = {
  title: tr.title, subtitle: tr.subtitle, playtime: tr.playtime, hostPlaytime: tr.hostPlaytime,
  kills: tr.kills, killTotal: tr.killTotal, achievements: tr.achievements, consistency: tr.consistency,
  noUpload: tr.noUpload, slot: tr.slot, footer: tr.footer,
  chipHearts: tr.chipHearts, chipStamina: tr.chipStamina, chipRupees: tr.chipRupees, chipWeapons: tr.chipWeapons,
  ringShrines: tr.ringShrines, ringTowers: tr.ringTowers, ringBeasts: tr.ringBeasts, ringKoroks: tr.ringKoroks,
  ringLocations: tr.ringLocations, ringCompendium: tr.ringCompendium,
  killName: (k) => killDisplayName(k, locale)
}

const model = buildCardModel(report, labels)
const scale = 2
const canvas = createCanvas(CARD_WIDTH * scale, CARD_HEIGHT * scale)
const ctx = canvas.getContext("2d")
ctx.scale(scale, scale)
renderCard(ctx, model)
fs.writeFileSync(out, canvas.toBuffer("image/png"))
console.log("wrote " + out + " (" + (CARD_WIDTH * scale) + "x" + (CARD_HEIGHT * scale) + ")")
console.log(JSON.stringify({ playtime: model.playtimeText, rings: model.rings.map((r) => r.label + " " + r.have + "/" + r.total), kills: model.kills, score: model.score }))
