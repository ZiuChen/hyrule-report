import fs from "node:fs"
import tables from "../packages/botw/src/gen/tables.json" with { type: "json" }

const CDN = "https://cdn.jsdelivr.net/gh/Chalmoro/BotW-Icons@main"
const slugs = [...tables.enemies.map((e) => e.slug), ...tables.legacyEnemies.map((e) => e.slug)]

const results = await Promise.all(
  slugs.map(async (slug) => {
    const url = CDN + "/Compendium/Enemy_" + slug + ".jpg"
    try {
      const res = await fetch(url, { method: "HEAD" })
      return { slug, ok: res.ok, status: res.status }
    } catch {
      return { slug, ok: false, status: 0 }
    }
  })
)
const bad = results.filter((r) => !r.ok)
console.log("enemy icons:", results.length - bad.length, "/", results.length)
console.log("missing:", bad.map((b) => b.slug + "(" + b.status + ")").join(", "))
fs.writeFileSync("/tmp/icon-report.json", JSON.stringify({ ok: results.filter((r) => r.ok).map((r) => r.slug), bad: bad.map((b) => b.slug) }, null, 2))
