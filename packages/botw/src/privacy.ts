import type { PrivacyRisk, SaveFolder } from "./contract.js"

export interface PrivacyInput {
  folder: SaveFolder
  hasPosition: boolean
  hasCaption: boolean
  captionTruncated: boolean
  mtime: number | null
}

/** What this save file tells a stranger about you. */
export function scanPrivacy(i: PrivacyInput): PrivacyRisk[] {
  const risks: PrivacyRisk[] = []
  if (i.folder.device) risks.push({ id: "device-name", level: "medium", params: { device: i.folder.device } })
  if (i.folder.uid) risks.push({ id: "user-id", level: "medium", params: { uid: i.folder.uid } })
  if (i.hasPosition) risks.push({ id: "exact-position", level: "high" })
  if (i.hasCaption) {
    risks.push({ id: "save-screenshot", level: i.captionTruncated ? "low" : "high" })
  }
  if (i.mtime) risks.push({ id: "last-played", level: "low" })
  if (i.folder.hostPlaytimeSec !== null) risks.push({ id: "host-playtime", level: "low" })
  return risks
}
