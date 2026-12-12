import fs from "node:fs"
import path from "node:path"
import { buildReport } from "../packages/botw/src/index.js"
import type { SaveFolder, SaveSlotInput } from "../packages/botw/src/contract.js"

const base = process.env.SAVE_DIR ?? ""
const slots: SaveSlotInput[] = []
for (const name of fs.readdirSync(base)) {
  const dir = path.join(base, name)
  if (!/^\d+$/.test(name) || !fs.statSync(dir).isDirectory()) continue
  const file = path.join(dir, "game_data.sav")
  if (!fs.existsSync(file)) continue
  const jpg = path.join(dir, "caption.jpg")
  slots.push({
    slot: Number(name),
    gameData: new Uint8Array(fs.readFileSync(file)),
    captionJpg: fs.existsSync(jpg) ? new Uint8Array(fs.readFileSync(jpg)) : undefined,
    mtime: fs.statSync(file).mtimeMs
  })
}

const folder: SaveFolder = { kind: "icloud", uid: "38ab53c456c07779f2a0de59fe6ec77c", device: "ziudemac-mini.local", hostPlaytimeSec: 43876.705556791974, slots }
const report = buildReport(folder, { locale: "zh-CN" })

const out = {
  source: report.source,
  slot: report.slot,
  playtime: report.playtimeSec,
  hostPlaytime: report.hostPlaytimeSec,
  player: report.player,
  position: report.position,
  progress: report.progress,
  compendium: report.compendium.byCategory,
  kills: { total: report.kills.total, top: report.kills.kinds.slice(0, 5) },
  achievements: report.achievements.filter((a) => a.unlocked).map((a) => a.id),
  privacy: report.privacy.risks.map((r) => r.id + ":" + r.level),
  consistency: report.consistency,
  slots: report.slots
}
console.log(JSON.stringify(out, null, 2))
