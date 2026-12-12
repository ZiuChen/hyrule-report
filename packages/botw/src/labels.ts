import type { KillCount, Locale } from "./contract.js"
import { ELEMENT, ENEMY_FAMILY, RANK, localise } from "./terms.js"

function humanise(slug: string): string {
  return slug.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2")
}

export function familyName(family: string, locale: Locale): string {
  return localise(ENEMY_FAMILY, family, locale) === family ? humanise(family) : localise(ENEMY_FAMILY, family, locale)
}

/** "Enemy_Bokoblin_Junior" -> "Red Bokoblin" / "红波克布林" / "赤ボコブリン" */
export function killDisplayName(k: Pick<KillCount, "family" | "element" | "rank">, locale: Locale): string {
  const parts: string[] = []
  if (k.element) parts.push(localise(ELEMENT, k.element, locale))
  if (k.rank) parts.push(localise(RANK, k.rank, locale))
  parts.push(familyName(k.family, locale))
  return locale === "en" ? parts.join(" ") : parts.join("")
}
