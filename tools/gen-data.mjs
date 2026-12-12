#!/usr/bin/env node
/**
 * Generates the static tables the report builder needs.
 *
 * Sources (build time only):
 *   - names: savage13/savefile.rs          src/hash.rs        BSD-2-Clause
 *   - types: savage13/botw-save-editor     src/gamedata.json  BSD-2-Clause
 *
 * The output only holds internal actor / flag identifiers (public via those repos)
 * plus categories derived from their prefixes. No game assets, no localised game text.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import zlib from "node:zlib"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "packages/botw/src/gen")
const cacheDir = path.join(root, ".cache")

const SOURCES = {
  names: {
    cache: "hash.rs",
    url: "https://raw.githubusercontent.com/savage13/savefile.rs/main/src/hash.rs",
    license: "BSD-2-Clause (c) 2025 savage13"
  },
  types: {
    cache: "gamedata.json",
    url: "https://raw.githubusercontent.com/savage13/botw-save-editor/master/src/gamedata.json",
    license: "BSD-2-Clause (c) 2024 savage13"
  }
}

function readSource(name) {
  const s = SOURCES[name]
  const p = path.join(cacheDir, s.cache)
  if (!fs.existsSync(p)) throw new Error("missing " + p + " (run: node tools/fetch-sources.mjs)")
  return fs.readFileSync(p, "utf8")
}

function parseNameList(text) {
  const names = []
  for (const raw of text.split("\n")) {
    const line = raw.trim()
    if (!line || line.startsWith("//")) continue
    const m = /^"([^"]+)",?$/.exec(line)
    if (m) names.push(m[1])
  }
  return names
}

const ELEMENTS = new Set(["Fire", "Ice", "Electric", "Water", "Wind", "Earth", "Bone", "Dark", "Gold", "Forest", "Snow", "Desert", "Thunder", "Sky"])
const RANKS = new Set(["Junior", "Middle", "Senior", "Little", "Baby", "Mini", "R", "01", "02", "00", "A", "B", "C"])

function parseEnemySlug(slug) {
  const parts = slug.split("_")
  const family = parts[0] || slug
  const rest = parts.slice(1)
  let element = null
  for (const p of rest) if (ELEMENTS.has(p)) element = p
  const ranks = rest.filter((p) => RANKS.has(p))
  return { family, element, rank: ranks.length ? ranks.join("_") : null }
}

function compendiumCategory(actor) {
  if (actor.startsWith("Enemy_")) return "monster"
  if (actor.startsWith("Animal_") || actor.startsWith("GameRomHorse")) return "creature"
  if (actor.startsWith("Item_") || actor === "BeeHome") return "material"
  if (actor.startsWith("Weapon_") || actor.endsWith("Arrow")) return "weapon"
  return "treasure"
}

function main() {
  const names = parseNameList(readSource("names"))
  if (names.length < 40000) throw new Error("suspicious name list size: " + names.length)
  const typesRaw = JSON.parse(readSource("types"))
  const types = {}
  for (const k of Object.keys(typesRaw)) types[(Number(k) >>> 0).toString()] = typesRaw[k]

  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

  const compendium = names
    .filter((n) => n.startsWith("IsRegisteredPictureBook_"))
    .map((n) => {
      const actor = n.slice("IsRegisteredPictureBook_".length)
      return { actor, category: compendiumCategory(actor) }
    })
    .sort((a, b) => cmp(a.actor, b.actor))

  const enemies = names
    .filter((n) => /^Defeated_Enemy_(.+)_Num$/.test(n))
    .map((n) => {
      const slug = n.slice("Defeated_Enemy_".length, -"_Num".length)
      const parsed = parseEnemySlug(slug)
      return { key: n, slug, family: parsed.family, element: parsed.element, rank: parsed.rank }
    })
    .sort((a, b) => cmp(a.slug, b.slug))

  const legacyEnemies = names
    .filter((n) => /^Defeated[A-Za-z]+Num$/.test(n))
    .map((n) => ({ key: n, slug: n.slice("Defeated".length, -"Num".length) }))

  const armor = names
    .filter((n) => /^IsGet_Armor_\d{3}_(Head|Upper|Lower)$/.test(n))
    .map((n) => {
      const m = /^IsGet_Armor_(\d{3})_(Head|Upper|Lower)$/.exec(n)
      return { key: n, id: m[1], part: m[2].toLowerCase() }
    })
    .sort((a, b) => cmp(a.id + a.part, b.id + b.part))

  const dungeons = names
    .filter((n) => /^Clear_Dungeon\d{3}$/.test(n))
    .map((n) => ({ key: n, index: Number(n.slice(-3)) }))
    .sort((a, b) => a.index - b.index)

  const towers = names.filter((n) => /^Location_MapTower\d{2}$/.test(n)).sort(cmp)
  const beasts = names.filter((n) => /^(Fire|Water|Wind|Electric)_Relic_Finished$/.test(n)).sort(cmp)
  const locations = names.filter((n) => n.startsWith("Location_") && !n.startsWith("Location_MapTower")).sort(cmp)
  const npcTalk = names.filter((n) => /^Npc_.*_Talk\d*$/.test(n))
  const minigames = names.filter((n) => /^MiniGame_.*_IsPlayed$/.test(n))
  const weaponKeys = names.filter((n) => /^IsGet_Weapon_/.test(n)).sort(cmp)
  const itemKeys = names.filter((n) => /^IsGet_Item_/.test(n)).sort(cmp)

  const tables = {
    builtAt: new Date().toISOString(),
    sources: {
      names: { url: SOURCES.names.url, license: SOURCES.names.license, count: names.length },
      types: { url: SOURCES.types.url, license: SOURCES.types.license, count: Object.keys(types).length }
    },
    compendium,
    enemies,
    legacyEnemies,
    armor,
    dungeons,
    towers,
    beasts,
    locations,
    weaponKeys,
    itemKeys,
    counts: {
      npcTalk: npcTalk.length,
      minigames: minigames.length,
      weapons: weaponKeys.length,
      items: itemKeys.length
    }
  }

  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, "tables.json"), JSON.stringify(tables))
  // Debug helper only, not shipped: needs the name list, not the other way round.
  fs.writeFileSync(path.join(cacheDir, "names.json"), JSON.stringify(Object.fromEntries(names.map((n) => [n, zlib.crc32(Buffer.from(n, "utf8"))]))))

  console.log("names=" + names.length + " types=" + Object.keys(types).length)
  console.log(
    "compendium=" + compendium.length +
    " enemies=" + enemies.length + "+" + legacyEnemies.length +
    " armor=" + armor.length +
    " dungeons=" + dungeons.length +
    " towers=" + towers.length +
    " beasts=" + beasts.length +
    " locations=" + locations.length
  )
  console.log("counts=" + JSON.stringify(tables.counts))
}

main()
