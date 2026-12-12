import { computed, ref } from "vue"

export type ThemeMode = "system" | "dark" | "light"
export type ResolvedTheme = "dark" | "light"

const KEY = "hyrule-report:theme"
const stored = (typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null) as ThemeMode | null
export const mode = ref<ThemeMode>(stored === "dark" || stored === "light" || stored === "system" ? stored : "system")
export const resolved = ref<ResolvedTheme>("dark")

const query = typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: light)") : null

function resolve(): ResolvedTheme {
  if (mode.value === "system") return query && query.matches ? "light" : "dark"
  return mode.value
}

export function applyTheme(): void {
  resolved.value = resolve()
  document.documentElement.dataset.theme = resolved.value
}

export function setTheme(next: ThemeMode): void {
  mode.value = next
  localStorage.setItem(KEY, next)
  applyTheme()
}

if (query) {
  const onChange = (): void => { if (mode.value === "system") applyTheme() }
  if (typeof query.addEventListener === "function") query.addEventListener("change", onChange)
  else query.addListener(onChange)
}

export function useTheme() {
  return {
    mode,
    resolved,
    isSystem: computed(() => mode.value === "system"),
    setTheme
  }
}
