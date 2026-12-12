/** game_data.sav versions. Layout (12-byte header + 8-byte records) is shared by all of them. */
export interface SaveVersion {
  label: string
  /** Byte length of game_data.sav for this version; used as a sanity check. */
  size: number
}

export const SAVE_VERSIONS: Record<number, SaveVersion> = {
  0x24e2: { label: "1.0.0", size: 896976 },
  0x24ee: { label: "1.1.0", size: 897160 },
  0x2588: { label: "1.2.0", size: 897112 },
  0x29c0: { label: "1.3.0", size: 907824 },
  0x2a46: { label: "1.3.1", size: 907824 },
  0x3ef8: { label: "1.3.3", size: 1020648 },
  0x3ef9: { label: "1.3.4", size: 1020648 },
  0x471a: { label: "1.4.1", size: 1027208 },
  0x471b: { label: "1.5.0", size: 1027208 },
  0x471e: { label: "1.6.0", size: 1027216 },
  0x4730: { label: "1.6+", size: 1027248 }
}

export const SAVE_HEADER_SIZE = 12
export const SAVE_RECORD_SIZE = 8

export function describeVersion(version: number): { label: string; known: boolean; expectedSize?: number } {
  const v = SAVE_VERSIONS[version]
  if (v) return { label: v.label, known: true, expectedSize: v.size }
  return { label: `0x${version.toString(16).padStart(4, "0")}`, known: false }
}
