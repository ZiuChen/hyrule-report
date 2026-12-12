const TABLE = /* @__PURE__ */ (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[i] = c >>> 0
  }
  return t
})()

const enc = new TextEncoder()

/** CRC-32 (IEEE 802.3), the hash Breath of the Wild uses for gamedata keys. */
export function crc32(input: string | Uint8Array): number {
  const bytes = typeof input === "string" ? enc.encode(input) : input
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    c = TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}
