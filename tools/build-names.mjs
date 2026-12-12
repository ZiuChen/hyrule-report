#!/usr/bin/env node
/**
 * Builds packages/botw/src/gen/names.json from the game's own message files.
 *
 * Input: a JSON produced by extracting the local romfs message packs:
 *   { en: { dungeon: {...}, actors: {...} }, zh: {...}, ja: {...} }
 * (see docs/names.md for how that file is produced from romfs Pack/Bootup_*.pack)
 *
 * Usage: node tools/build-names.mjs /path/to/botw_names_3lang.json
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const srcPath = process.argv[2] ?? "/tmp/botw_names_3lang.json"
const tables = JSON.parse(fs.readFileSync(path.join(root, "packages/botw/src/gen/tables.json"), "utf8"))
const src = JSON.parse(fs.readFileSync(srcPath, "utf8"))

const en = src.en ?? {}
const zh = src.zh ?? src["zh-CN"] ?? {}
const ja = src.ja ?? {}

/** JP shrine names carry ruby escapes (0x0E) — drop anything after them. */
const clean = (s) => (typeof s === "string" ? s.replace(/\u000e[\s\S]*$/, "").trim() : "")
const pick = (a, b, c) => {
  const entry = {}
  if (a) entry.en = a
  if (b) entry["zh-CN"] = b
  if (c) entry.ja = c
  return entry
}

const out = {
  meta: {
    source: path.basename(srcPath),
    generatedAt: new Date().toISOString(),
    note: "Official display names taken from the game's message files. Names only, no descriptions."
  },
  enemy: {},
  shrine: {},
  compendium: {},
  armor: {}
}

let shrineCount = 0
for (const d of tables.dungeons) {
  const key = "Dungeon" + String(d.index).padStart(3, "0")
  const full = en.dungeon?.[key]
  if (!full) continue
  const master = en.dungeon?.[key + "_master"] ?? ""
  const jaMaster = clean(ja.dungeon?.[key + "_master"] ?? "")
  const jaFull = jaMaster ? jaMaster + "の祠" : clean(ja.dungeon?.[key] ?? "")
  out.shrine[key] = pick(full, zh.dungeon?.[key], jaFull)
  shrineCount++
}

let enemyCount = 0
for (const e of tables.enemies) {
  const key = "Enemy_" + e.slug + "_Name"
  if (!en.actors?.[key]) continue
  out.enemy[e.slug] = pick(en.actors[key], zh.actors?.[key], clean(ja.actors?.[key]))
  enemyCount++
}

let compendiumCount = 0
for (const c of tables.compendium) {
  const key = c.actor + "_Name"
  if (!en.actors?.[key]) continue
  out.compendium[c.actor] = pick(en.actors[key], zh.actors?.[key], clean(ja.actors?.[key]))
  compendiumCount++
}

let armorCount = 0
for (const a of tables.armor) {
  const actor = a.key.replace(/^IsGet_/, "")
  const key = actor + "_Name"
  if (!en.actors?.[key]) continue
  out.armor[actor] = pick(en.actors[key], zh.actors?.[key], clean(ja.actors?.[key]))
  armorCount++
}

const target = path.join(root, "packages/botw/src/gen/names.json")
fs.writeFileSync(target, JSON.stringify(out, null, 1) + "\n")
console.log(
  "wrote " + target +
  " shrine=" + shrineCount + "/" + tables.dungeons.length +
  " enemy=" + enemyCount + "/" + tables.enemies.length +
  " compendium=" + compendiumCount + "/" + tables.compendium.length +
  " armor=" + armorCount + "/" + tables.armor.length
)
