import type { SaveFolder, SaveSlotInput, SourceKind } from "@hyrule-report/botw"

export interface PickedFile { path: string; file: File }

const dec = new TextDecoder()

async function collect(entry: any, prefix: string, out: PickedFile[]): Promise<void> {
  if (!entry) return
  if (entry.isFile) {
    const file: File = await new Promise((resolve, reject) => entry.file(resolve, reject))
    out.push({ path: prefix + entry.name, file })
    return
  }
  if (entry.isDirectory) {
    const reader = entry.createReader()
    for (;;) {
      const batch: any[] = await new Promise((resolve, reject) => reader.readEntries(resolve, reject))
      if (batch.length === 0) break
      for (const child of batch) await collect(child, prefix + entry.name + "/", out)
    }
  }
}

/** Turn a drag & drop event into a flat file list with relative paths. */
export async function fromDataTransfer(dt: DataTransfer): Promise<PickedFile[]> {
  const out: PickedFile[] = []
  const entries: any[] = []
  for (const item of Array.from(dt.items)) {
    const entry = typeof item.webkitGetAsEntry === "function" ? item.webkitGetAsEntry() : null
    if (entry) entries.push(entry)
  }
  if (entries.length > 0) {
    for (const entry of entries) await collect(entry, "", out)
    return out
  }
  for (const file of Array.from(dt.files)) out.push({ path: file.name, file })
  return out
}

/** <input type="file" webkitdirectory> gives us webkitRelativePath; strip the picked root. */
export function fromFileList(files: FileList): PickedFile[] {
  const out: PickedFile[] = []
  for (const file of Array.from(files)) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
    out.push({ path: rel, file })
  }
  return out
}

function detectKind(paths: string[]): { kind: SourceKind; uid: string | null } {
  for (const p of paths) {
    const m1 = /\/profile\/save\/([0-9a-f]{8,})\//.exec(p)
    if (m1) return { kind: "mng", uid: m1[1] }
    const m2 = /\/Users\/([0-9a-zA-Z]+)\/Saves\//.exec(p)
    if (m2) return { kind: "icloud", uid: m2[1] }
    if (/\/mlc01\//.test(p)) return { kind: "cemu", uid: null }
    const m3 = /\/save_data_[^/]*\/([0-9a-f]{16})\//.exec(p)
    if (m3) return { kind: "yuzu", uid: m3[1] }
  }
  return { kind: "directory", uid: null }
}

function plistValue(xml: string, key: string): string | null {
  const re = new RegExp("<key>" + key + "</key>\\s*<string>([^<]*)</string>")
  const m = re.exec(xml)
  return m ? m[1] : null
}

export async function loadFolder(files: PickedFile[]): Promise<SaveFolder> {
  const paths = files.map((f) => f.path)
  const { kind, uid: pathUid } = detectKind(paths)
  const byPath = new Map(files.map((f) => [f.path, f.file]))

  const saves = files.filter((f) => f.path.endsWith("game_data.sav"))
  if (saves.length === 0) throw new Error("NO_SAVE")

  const slots: SaveSlotInput[] = []
  for (const entry of saves) {
    const dir = entry.path.slice(0, entry.path.lastIndexOf("/"))
    const dirName = dir.slice(dir.lastIndexOf("/") + 1)
    const slot = /^\d+$/.test(dirName) ? Number(dirName) : slots.length
    const caption = byPath.get(dir + "/caption.jpg")
    slots.push({
      slot,
      gameData: new Uint8Array(await entry.file.arrayBuffer()),
      captionJpg: caption ? new Uint8Array(await caption.arrayBuffer()) : undefined,
      mtime: entry.file.lastModified || null
    })
  }
  slots.sort((a, b) => a.slot - b.slot)

  let device: string | null = null
  let uid = pathUid
  const plist = files.find((f) => f.path.endsWith("sync.plist"))
  if (plist) {
    const xml = dec.decode(new Uint8Array(await plist.file.arrayBuffer()))
    device = plistValue(xml, "device")
    uid = uid ?? plistValue(xml, "uid")
  }

  let hostPlaytimeSec: number | null = null
  const playtime = files.find((f) => f.path.endsWith("profile/playtime.json"))
  if (playtime) {
    try {
      const json = JSON.parse(dec.decode(new Uint8Array(await playtime.file.arrayBuffer())))
      if (typeof json.seconds === "number") hostPlaytimeSec = json.seconds
    } catch { /* ignore */ }
  }

  return { kind, uid, device, hostPlaytimeSec, slots }
}
