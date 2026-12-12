import type { KillCount, Locale } from "./contract.js"
import { ELEMENT, ENEMY_FAMILY, RANK, localise } from "./terms.js"
import { officialNameStrict } from "./names.js"

function humanise(slug: string): string {
  return slug.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2")
}

export function familyName(family: string, locale: Locale): string {
  const known = localise(ENEMY_FAMILY, family, locale)
  return known === family ? humanise(family) : known
}

/** Skeletal enemies get their own names in every language, and no rank prefix. */
const STAL_EN: Record<string, string> = {
  Bokoblin: "Stalkoblin",
  Moriblin: "Stalmoblin",
  Lizalfos: "Stalizalfos"
}

function derivedName(k: Pick<KillCount, "family" | "element" | "rank">, locale: Locale): string {
  const family = familyName(k.family, locale)

  if (k.element === "Bone") {
    if (locale === "en") return STAL_EN[k.family] ?? "Stal" + family.toLowerCase()
    if (locale === "zh-CN") return "骷髅" + family
    return "スタル" + family
  }

  const parts: string[] = []
  if (k.element) parts.push(localise(ELEMENT, k.element, locale))
  if (k.rank) parts.push(localise(RANK, k.rank, locale))
  parts.push(family)
  return locale === "en" ? parts.join(" ") : parts.join("")
}

/** Official name first (when the table knows this slug), derived name otherwise. */
export function killDisplayName(
  k: Pick<KillCount, "family" | "element" | "rank"> & { slug?: string },
  locale: Locale
): string {
  if (k.slug) {
    // Strict: a derived Japanese name ("青ボコブリン") beats an English fallback.
    const official = officialNameStrict("enemy", k.slug, locale)
    if (official) return official
  }
  return derivedName(k, locale)
}
