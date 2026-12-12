const KEY: Record<string, string> = {
  "device-name": "device",
  "user-id": "uid",
  "exact-position": "position",
  "save-screenshot": "screenshot",
  "last-played": "mtime",
  "host-playtime": "hostPlaytime"
}

export function privacyKey(id: string, level: string): string {
  if (id === "save-screenshot" && level === "low") return "screenshotTruncated"
  return KEY[id] ?? id
}
