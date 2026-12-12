import { SAVE_HEADER_SIZE, SAVE_RECORD_SIZE, describeVersion } from "./versions.js"

export type GamedataTable = Map<number, number[]>

export interface ParsedSave {
  version: number
  versionLabel: string
  versionKnown: boolean
  size: number
  records: number
  keys: number
  /** crc32(key name) -> raw u32 values (arrays and strings repeat the same hash). */
  table: GamedataTable
  /** The 4-byte tail some files carry after the last record. */
  trailing: number | null
  warnings: string[]
}

const utf8 = new TextDecoder("utf-8", { fatal: false })
const view = new DataView(new ArrayBuffer(4))
const bytes = new Uint8Array(view.buffer)

export function parseGameData(input: ArrayBuffer | Uint8Array): ParsedSave {
  const buf = input instanceof Uint8Array ? input : new Uint8Array(input)
  if (buf.byteLength < SAVE_HEADER_SIZE + SAVE_RECORD_SIZE) {
    throw new Error("save: file is too small to be a game_data.sav")
  }
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const version = dv.getUint32(0, true)
  const marker = dv.getUint32(4, true)
  const unknown = dv.getUint32(8, true)
  if (marker !== 0xffffffff) throw new Error(`save: bad marker 0x${marker.toString(16)}`)
  if (unknown !== 1) throw new Error(`save: bad header word 0x${unknown.toString(16)}`)

  const v = describeVersion(version)
  const warnings: string[] = []
  if (!v.known) warnings.push(`unknown version 0x${version.toString(16)}`)
  else if (v.expectedSize !== undefined && v.expectedSize !== buf.byteLength) {
    warnings.push(`unexpected size ${buf.byteLength} for version ${v.label} (expected ${v.expectedSize})`)
  }

  const table: GamedataTable = new Map()
  let off = SAVE_HEADER_SIZE
  let records = 0
  for (; off + SAVE_RECORD_SIZE <= buf.byteLength; off += SAVE_RECORD_SIZE) {
    const hash = dv.getUint32(off, true)
    const value = dv.getUint32(off + 4, true)
    const list = table.get(hash)
    if (list === undefined) table.set(hash, [value])
    else list.push(value)
    records++
  }
  const trailing = off + 4 <= buf.byteLength ? dv.getUint32(off, true) : null
  if (trailing !== null && trailing !== 0xffffffff) {
    warnings.push(`unexpected trailing word 0x${trailing.toString(16)}`)
  }

  return {
    version, versionLabel: v.label, versionKnown: v.known,
    size: buf.byteLength, records, keys: table.size, table, trailing, warnings
  }
}

/* ---------- value decoding ---------- */

export function asInt(v: number[] | undefined): number | undefined {
  return v && v.length > 0 ? v[0]! | 0 : undefined
}
export function asUint(v: number[] | undefined): number | undefined {
  return v && v.length > 0 ? v[0]! >>> 0 : undefined
}
export function asBool(v: number[] | undefined): boolean {
  return !!v && v.length > 0 && v[0] !== 0 && v[0] !== 0xffffffff
}
export function asFloat(v: number[] | undefined): number | undefined {
  if (!v || v.length === 0) return undefined
  view.setUint32(0, v[0]! >>> 0, true)
  return view.getFloat32(0, true)
}
export function asFloats(v: number[] | undefined, count: number): number[] | undefined {
  if (!v || v.length < count) return undefined
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    view.setUint32(0, v[i]! >>> 0, true)
    out.push(view.getFloat32(0, true))
  }
  return out
}

/** Fixed-size, NUL-terminated u32-packed string (e.g. PorchItem entries are 16 u32 = 64 bytes). */
export function u32sToString(v: number[]): string {
  const out = new Uint8Array(v.length * 4)
  for (let i = 0; i < v.length; i++) {
    const n = v[i]! >>> 0
    out[i * 4] = n & 0xff
    out[i * 4 + 1] = (n >>> 8) & 0xff
    out[i * 4 + 2] = (n >>> 16) & 0xff
    out[i * 4 + 3] = (n >>> 24) & 0xff
  }
  let end = out.indexOf(0)
  if (end < 0) end = out.length
  return utf8.decode(out.subarray(0, end))
}

export function asString(v: number[] | undefined): string | undefined {
  if (!v || v.length === 0) return undefined
  const s = u32sToString(v)
  return s.length > 0 ? s : undefined
}

/** Split a repeated-hash value run into fixed-width chunks (strings arrays). */
export function chunkFixed(v: number[] | undefined, width: number): string[] {
  if (!v) return []
  const out: string[] = []
  for (let i = 0; i + width <= v.length; i += width) {
    const s = u32sToString(v.slice(i, i + width))
    if (s.length > 0) out.push(s)
  }
  return out
}

/** Raw bytes of a u32-packed string, useful for hashing/dedup. */
export function u32sToBytes(v: number[]): Uint8Array {
  const out = new Uint8Array(v.length * 4)
  for (let i = 0; i < v.length; i++) {
    const n = v[i]! >>> 0
    out[i * 4] = n & 0xff
    out[i * 4 + 1] = (n >>> 8) & 0xff
    out[i * 4 + 2] = (n >>> 16) & 0xff
    out[i * 4 + 3] = (n >>> 24) & 0xff
  }
  return out
}

export { bytes as _scratchBytes }
