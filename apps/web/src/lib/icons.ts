/**
 * Icons are hot-linked from a third-party CDN, never bundled: the artwork stays
 * Nintendo's. Filenames are the internal actor names we already have.
 */
const CDN = "https://cdn.jsdelivr.net/gh/Chalmoro/BotW-Icons@main"

/** Files that are known not to exist upstream (aggregate counters without a species). */
const MISSING = new Set(["Golem", "ForestGiant"])

export function compendiumIcon(actor: string): string {
  return CDN + "/Compendium/" + actor + ".jpg"
}

export function armorIcon(armorKey: string): string {
  return CDN + "/Armor/" + armorKey + ".png"
}

/** "Bokoblin_Junior" -> Compendium/Enemy_Bokoblin_Junior.jpg */
export function enemyIcon(slug: string): string | null {
  if (MISSING.has(slug)) return null
  return CDN + "/Compendium/Enemy_" + slug + ".jpg"
}
