import fs from "node:fs"
import path from "node:path"
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas"
import { buildReport, killDisplayName, type SaveFolder, type SaveSlotInput } from "../packages/botw/src/index.js"
import { encode } from "qrcode-encoder"
import { buildCardModel, renderCard, CARD_WIDTH, CARD_HEIGHT, type CardLabels, type Theme } from "../packages/card/src/index.js"

const base = process.env.SAVE_DIR ?? ""
const out = process.env.OUT ?? "/tmp/hyrule-card.png"
const locale = (process.env.LOCALE ?? "zh-CN") as "en" | "zh-CN" | "ja"
const theme = (process.env.THEME ?? "dark") as Theme

for (const f of ["/System/Library/Fonts/PingFang.ttc", "/System/Library/Fonts/Palatino.ttc", "/System/Library/Fonts/Supplemental/Palatino.ttc", "/System/Library/Fonts/Helvetica.ttc"]) {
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

const CDN = "https://cdn.jsdelivr.net/gh/Chalmoro/BotW-Icons@main"

const labels: CardLabels = {
  title: "Hyrule Report",
  subtitle: locale === "zh-CN" ? "旷野之息 · 存档体检" : locale === "ja" ? "ブレス オブ ザ ワイルド · セーブ診断" : "Breath of the Wild · save report",
  playtime: locale === "zh-CN" ? "游玩时长" : locale === "ja" ? "プレイ時間" : "Play time",
  hostPlaytime: locale === "zh-CN" ? "宿主记录" : locale === "ja" ? "ランチャー記録" : "Launcher time",
  kills: locale === "zh-CN" ? "击杀榜" : locale === "ja" ? "討伐ランキング" : "Kill board",
  killTotal: locale === "zh-CN" ? "合计 {n}" : locale === "ja" ? "合計 {n}" : "{n} defeats",
  bosses: locale === "zh-CN" ? "Boss 击杀" : locale === "ja" ? "フィールドボス" : "Field bosses",
  grade: "GRADE",
  achievements: locale === "zh-CN" ? "成就" : locale === "ja" ? "実績" : "Achievements",
  tagline: locale === "zh-CN" ? "把《旷野之息》存档变成一张可分享的战绩卡。" : locale === "ja" ? "セーブを共有できるカードに。" : "Turn a BotW save into a shareable report card.",
  slot: locale === "zh-CN" ? "档位" : locale === "ja" ? "スロット" : "Slot",
  footer: "hyrule-report",
  chipHearts: locale === "zh-CN" ? "红心" : locale === "ja" ? "ハート" : "Hearts",
  chipStamina: locale === "zh-CN" ? "精力" : locale === "ja" ? "スタミナ" : "Stamina",
  chipRupees: locale === "zh-CN" ? "卢比" : locale === "ja" ? "ルピー" : "Rupees",
  chipWeapons: locale === "zh-CN" ? "武器" : locale === "ja" ? "武器" : "Weapons",
  ringShrines: locale === "zh-CN" ? "神庙" : locale === "ja" ? "試練" : "Shrines",
  ringTowers: locale === "zh-CN" ? "塔" : locale === "ja" ? "タワー" : "Towers",
  ringBeasts: locale === "zh-CN" ? "神兽" : locale === "ja" ? "神獣" : "Beasts",
  ringKoroks: locale === "zh-CN" ? "呀哈哈" : locale === "ja" ? "コログ" : "Koroks",
  ringLocations: locale === "zh-CN" ? "地点" : locale === "ja" ? "地名" : "Places",
  ringCompendium: locale === "zh-CN" ? "图鉴" : locale === "ja" ? "図鑑" : "Compendium",
  killName: (k) => killDisplayName(k, locale),
  killIcon: (slug) => CDN + "/Compendium/Enemy_" + slug + ".jpg"
}

const URL = "https://github.com/ZiuChen/hyrule-report"
const model = { ...buildCardModel(report, labels), url: URL, qr: encode(URL) }
const allKills = [...model.kills, ...model.bossKills]
const loaded = await Promise.all(
  allKills.map(async (k) => {
    if (!k.icon) return null
    try { return await loadImage(k.icon) } catch { return null }
  })
)
const images: Record<string, Awaited<ReturnType<typeof loadImage>> | null> = {}
allKills.forEach((k, i) => { images[k.slug] = loaded[i] })

const scale = 2
const canvas = createCanvas(CARD_WIDTH * scale, CARD_HEIGHT * scale)
const ctx = canvas.getContext("2d")
ctx.scale(scale, scale)
renderCard(ctx, model, CARD_WIDTH, CARD_HEIGHT, { theme, images })
fs.writeFileSync(out, canvas.toBuffer("image/png"))
console.log("wrote " + out + " theme=" + theme)