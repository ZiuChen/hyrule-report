import { createI18n } from "vue-i18n"
import en from "./locales/en.json"
import zhCN from "./locales/zh-CN.json"
import ja from "./locales/ja.json"

export const SUPPORTED = ["en", "zh-CN", "ja"] as const
export type AppLocale = (typeof SUPPORTED)[number]

function detect(): AppLocale {
  const saved = localStorage.getItem("hyrule-report:locale")
  if (saved && (SUPPORTED as readonly string[]).includes(saved)) return saved as AppLocale
  const nav = navigator.language
  if (nav.startsWith("zh")) return "zh-CN"
  if (nav.startsWith("ja")) return "ja"
  return "en"
}

export const i18n = createI18n({
  legacy: false,
  locale: detect(),
  fallbackLocale: "en",
  messages: { en, "zh-CN": zhCN, ja }
})

export function setLocale(locale: AppLocale): void {
  i18n.global.locale.value = locale
  localStorage.setItem("hyrule-report:locale", locale)
  document.documentElement.lang = locale
}
