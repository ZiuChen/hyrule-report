import namesRaw from "./gen/names.json"
import type { Locale } from "./contract.js"

export type NameKind = "enemy" | "shrine" | "compendium" | "armor"

interface NameEntry { en?: string; "zh-CN"?: string; ja?: string }

interface NameFile {
  meta: { source: string; generatedAt: string | null; note?: string }
  enemy: Record<string, NameEntry>
  shrine: Record<string, NameEntry>
  compendium: Record<string, NameEntry>
  armor: Record<string, NameEntry>
}

const names = namesRaw as unknown as NameFile

export const NAMES_META = names.meta

export function hasOfficialNames(kind?: NameKind): boolean {
  if (kind) return Object.keys(names[kind]).length > 0
  return (["enemy", "shrine", "compendium", "armor"] as NameKind[]).some((k) => Object.keys(names[k]).length > 0)
}

/** Exact-locale lookup: no English fallback. Use when a derived name reads better. */
export function officialNameStrict(kind: NameKind, key: string, locale: Locale): string | null {
  const value = names[kind][key]?.[locale]
  return value && value.length > 0 ? value : null
}

/**
 * Official localised name, when the table has it. Callers keep their derived
 * fallback so a partial table degrades per-entry instead of per-language.
 */
export function officialName(kind: NameKind, key: string, locale: Locale): string | null {
  const entry = names[kind][key]
  if (!entry) return null
  // Japanese entries with ruby annotations are dropped by the extractor, so fall
  // back to English rather than showing an internal id.
  const value = entry[locale] ?? entry.en
  return value && value.length > 0 ? value : null
}
