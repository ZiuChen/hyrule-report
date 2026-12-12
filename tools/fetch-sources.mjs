#!/usr/bin/env node
/** Downloads the two upstream dictionaries into .cache/ so gen-data.mjs can run offline. */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const cache = path.join(root, ".cache")
const files = [
  ["hash.rs", "https://raw.githubusercontent.com/savage13/savefile.rs/main/src/hash.rs"],
  ["gamedata.json", "https://raw.githubusercontent.com/savage13/botw-save-editor/master/src/gamedata.json"]
]

fs.mkdirSync(cache, { recursive: true })
for (const [name, url] of files) {
  const target = path.join(cache, name)
  if (fs.existsSync(target)) {
    console.log("skip " + name)
    continue
  }
  const res = await fetch(url)
  if (!res.ok) throw new Error(url + ": " + res.status)
  fs.writeFileSync(target, await res.text())
  console.log("saved " + name)
}
