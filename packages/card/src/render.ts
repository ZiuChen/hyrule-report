import { formatKillCount, type CardModel } from "./model.js"
import { HEART_PIXELS, HEART_W } from "./heart.js"

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1350

export type Theme = "dark" | "light"

export interface Palette {
  bg1: string
  bg2: string
  ink: string
  dim: string
  faint: string
  gold: string
  goldSoft: string
  accent: string
  line: string
  lineStrong: string
  panel: string
  heart: string
  stamina: string
  rupee: string
  qrPlate: string
  qrInk: string
}

export const PALETTES: Record<Theme, Palette> = {
  dark: {
    bg1: "#080d0e",
    bg2: "#101a1c",
    ink: "#f2e9d8",
    dim: "rgba(242,233,216,0.62)",
    faint: "rgba(242,233,216,0.34)",
    gold: "#d8b26a",
    goldSoft: "#efcb8b",
    accent: "#79e0d2",
    line: "rgba(216,178,106,0.20)",
    lineStrong: "rgba(216,178,106,0.42)",
    panel: "rgba(242,233,216,0.045)",
    heart: "#e5645c",
    stamina: "#8ef07a",
    rupee: "#7fd86a",
    qrPlate: "transparent",
    qrInk: "#f2e9d8"
  },
  light: {
    bg1: "#f6efe2",
    bg2: "#ece0cb",
    ink: "#2a2118",
    dim: "rgba(42,33,24,0.66)",
    faint: "rgba(42,33,24,0.38)",
    gold: "#8e6b2e",
    goldSoft: "#a9843c",
    accent: "#1c6f65",
    line: "rgba(122,92,44,0.24)",
    lineStrong: "rgba(122,92,44,0.48)",
    panel: "rgba(255,253,246,0.6)",
    heart: "#bf3b33",
    stamina: "#3f8f3f",
    rupee: "#2f7a3a",
    qrPlate: "transparent",
    qrInk: "#2a2118"
  }
}

const FONT_SERIF = '\"Iowan Old Style\", \"Palatino Linotype\", Palatino, \"Songti SC\", serif'
const FONT_SANS = '\"SF Pro Text\", \"PingFang SC\", \"Hiragino Sans\", Arial, sans-serif'

function serif(weight: number, size: number): string {
  return String(weight) + " " + String(size) + "px " + FONT_SERIF
}
function sans(weight: number, size: number): string {
  return String(weight) + " " + String(size) + "px " + FONT_SANS
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function background(ctx: CanvasRenderingContext2D, w: number, h: number, p: Palette): void {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, p.bg1)
  g.addColorStop(0.55, p.bg1)
  g.addColorStop(1, p.bg2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  const glow = ctx.createRadialGradient(w * 0.84, h * 0.08, 0, w * 0.84, h * 0.08, w * 0.85)
  glow.addColorStop(0, "rgba(216,178,106,0.16)")
  glow.addColorStop(0.5, "rgba(216,178,106,0.04)")
  glow.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  const rand = mulberry(20261212)
  ctx.fillStyle = p.ink
  for (let i = 0; i < 1100; i++) {
    ctx.globalAlpha = 0.02 + rand() * 0.05
    ctx.fillRect(rand() * w, rand() * h, rand() * 1.4 + 0.3, rand() * 1.4 + 0.3)
  }
  ctx.globalAlpha = 1
}

function cornerBrackets(ctx: CanvasRenderingContext2D, w: number, h: number, pad: number, p: Palette): void {
  const len = 26
  ctx.strokeStyle = p.lineStrong
  ctx.lineWidth = 1
  const corners: [number, number, number, number][] = [
    [pad, pad, 1, 1], [w - pad, pad, -1, 1], [pad, h - pad, 1, -1], [w - pad, h - pad, -1, -1]
  ]
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath()
    ctx.moveTo(x + dx * len, y)
    ctx.lineTo(x, y)
    ctx.lineTo(x, y + dy * len)
    ctx.stroke()
  }
}

/* ---------------- HUD ---------------- */

/** Pixel hearts, top-left. Returns the y the block ends at. */
function drawHearts(ctx: CanvasRenderingContext2D, x: number, y: number, hearts: number, p: Palette): number {
  const total = Math.max(0, Math.min(40, Math.round(hearts)))
  const size = total > 20 ? 22 : total > 10 ? 26 : 30
  const gap = total > 20 ? 5 : 7
  const perRow = 10
  const unit = size / HEART_W
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / perRow)
    const col = i % perRow
    const hx = x + col * (size + gap)
    const hy = y + row * (size * 0.86 + gap)
    ctx.fillStyle = p.heart
    for (const [px, py] of HEART_PIXELS) {
      ctx.fillRect(hx + px * unit, hy + py * unit, unit + 0.4, unit + 0.4)
    }
  }
  const rows = Math.max(1, Math.ceil(total / perRow))
  return y + rows * (size * 0.86 + gap)
}

/**
 * In-game stamina gauge: one thick inner wheel, thinner wheels stacking outward
 * as vessels are collected. Same numbers are used by the DOM card.
 */
export const STAMINA_RINGS = [
  { r: 20, w: 9 },
  { r: 31, w: 5.5 },
  { r: 38, w: 4 }
] as const

function drawStamina(ctx: CanvasRenderingContext2D, cx: number, cy: number, stamina: number, p: Palette): void {
  const rings = Math.max(1, Math.min(3, Math.ceil(stamina - 0.001)))
  for (let i = 0; i < rings; i++) {
    const ring = STAMINA_RINGS[i]
    const pct = Math.max(0, Math.min(1, stamina - i))
    ctx.lineWidth = ring.w
    ctx.strokeStyle = p.line
    ctx.lineCap = "butt"
    ctx.beginPath()
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2)
    ctx.stroke()
    if (pct <= 0) continue
    ctx.strokeStyle = p.stamina
    ctx.lineCap = "round"
    const start = -Math.PI / 2
    ctx.beginPath()
    ctx.arc(cx, cy, ring.r, start, start + Math.PI * 2 * pct)
    ctx.stroke()
  }
  ctx.lineCap = "butt"
}

function drawRupee(ctx: CanvasRenderingContext2D, rightX: number, baseline: number, rupees: number, p: Palette): void {
  ctx.fillStyle = p.ink
  ctx.font = serif(700, 34)
  ctx.textAlign = "right"
  ctx.fillText(String(rupees), rightX, baseline)
  const labelW = ctx.measureText(String(rupees)).width
  const iconW = 20
  const iconH = 28
  const iconX = rightX - labelW - 12 - iconW
  const iconY = baseline - iconH + 4
  ctx.fillStyle = p.rupee
  ctx.beginPath()
  ctx.moveTo(iconX + iconW / 2, iconY)
  ctx.lineTo(iconX + iconW, iconY + iconH / 2)
  ctx.lineTo(iconX + iconW / 2, iconY + iconH)
  ctx.lineTo(iconX, iconY + iconH / 2)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = "rgba(0,0,0,0.25)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(iconX + iconW / 2, iconY + 3)
  ctx.lineTo(iconX + iconW / 2, iconY + iconH - 3)
  ctx.stroke()
  ctx.textAlign = "left"
}

function drawGrade(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, letter: string, p: Palette): void {
  ctx.strokeStyle = p.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(cx, cy, r + 34, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([1, 5])
  ctx.beginPath()
  ctx.arc(cx, cy, r + 16, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = p.panel
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = p.lineStrong
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = p.gold
  ctx.font = serif(700, letter.length > 1 ? 46 : 54)
  ctx.textAlign = "center"
  ctx.fillText(letter, cx, cy + 18)
  ctx.textAlign = "left"
}

function drawQr(ctx: CanvasRenderingContext2D, matrix: boolean[][], x: number, y: number, size: number, p: Palette): void {
  const n = matrix.length
  const quiet = 2
  const module = size / (n + quiet * 2)
  const offset = x + module * quiet
  const offsetY = y + module * quiet
  ctx.fillStyle = p.qrInk
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c]) continue
      ctx.fillRect(offset + c * module, offsetY + r * module, module + 0.35, module + 0.35)
    }
  }
}

/* ---------------- card ---------------- */

export interface RenderOptions {
  theme?: Theme
  images?: Record<string, CanvasImageSource | null | undefined>
}

export function renderCard(ctx: CanvasRenderingContext2D, m: CardModel, width = CARD_WIDTH, height = CARD_HEIGHT, opts: RenderOptions = {}): void {
  const p = PALETTES[opts.theme ?? "dark"]
  const pad = 74
  background(ctx, width, height, p)
  cornerBrackets(ctx, width, height, 30, p)

  ctx.textBaseline = "alphabetic"

  /* HUD: hearts, then the stamina wheel under them */
  const heartsBottom = drawHearts(ctx, pad, 58, m.hearts, p)
  const staminaSize = m.hearts >= 20 ? 60 : m.hearts >= 10 ? 68 : 78
  const staminaCx = pad + staminaSize / 2
  const staminaCy = heartsBottom + 8 + staminaSize / 2
  drawStamina(ctx, staminaCx, staminaCy, m.stamina, p)

  /* grade medallion, top-right, rupees to its left */
  const medalR = 58
  const medalX = width - pad - medalR
  const medalY = 122
  drawGrade(ctx, medalX, medalY, medalR, m.gradeLetter, p)
  drawRupee(ctx, medalX - medalR - 44, medalY + 10, m.rupees, p)

  /* brand, centred between the two HUD blocks */
  ctx.textAlign = "center"
  ctx.fillStyle = p.gold
  ctx.font = serif(600, 22)
  ctx.letterSpacing = "6px"
  ctx.fillText(m.title.toUpperCase(), width / 2, 84)
  ctx.letterSpacing = "0px"
  ctx.fillStyle = p.dim
  ctx.font = sans(400, 15)
  ctx.fillText(m.subtitle, width / 2, 108)
  ctx.textAlign = "left"

  /* hero */
  ctx.fillStyle = p.dim
  ctx.font = serif(500, 24)
  ctx.letterSpacing = "3px"
  ctx.fillText(m.playtimeCaption.toUpperCase(), pad, 216)
  ctx.letterSpacing = "0px"

  ctx.fillStyle = p.ink
  ctx.font = serif(700, 96)
  ctx.fillText(m.playtimeText, pad - 4, 306)

  if (m.hostPlaytimeText) {
    ctx.fillStyle = p.goldSoft
    ctx.font = sans(400, 19)
    ctx.fillText(m.hostPlaytimeCaption + " · " + m.hostPlaytimeText, pad, 344)
  }

  /* rule */
  const ruleY = 380
  ctx.strokeStyle = p.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(pad, ruleY)
  ctx.lineTo(width - pad, ruleY)
  ctx.stroke()
  ctx.save()
  ctx.translate(pad, ruleY)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = p.gold
  ctx.fillRect(-2.5, -2.5, 5, 5)
  ctx.restore()

  /* rings */
  const ringY = 480
  const colW = (width - pad * 2) / m.rings.length
  m.rings.forEach((ring, i) => {
    const cx = pad + colW * i + colW / 2
    const r = 40
    ctx.lineWidth = 1
    ctx.strokeStyle = p.line
    ctx.setLineDash([1, 4])
    ctx.beginPath()
    ctx.arc(cx, ringY, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    if (ring.pct > 0) {
      ctx.lineCap = "round"
      ctx.lineWidth = 6
      ctx.strokeStyle = ring.color
      const start = -Math.PI / 2
      ctx.beginPath()
      ctx.arc(cx, ringY, r, start, start + Math.PI * 2 * ring.pct)
      ctx.stroke()
    }
    ctx.textAlign = "center"
    ctx.fillStyle = p.ink
    ctx.font = serif(700, 25)
    ctx.fillText(String(ring.have), cx, ringY + 7)
    ctx.fillStyle = p.faint
    ctx.font = sans(400, 14)
    ctx.fillText("/" + String(ring.total), cx, ringY + 26)
    ctx.fillStyle = p.dim
    ctx.font = sans(400, 19)
    ctx.fillText(ring.label, cx, ringY + 76)
  })
  ctx.textAlign = "left"

  /* kills: field monsters left, bosses right */
  const killColW = 440
  const colGap = 52
  const leftX = pad
  const rightX = pad + killColW + colGap
  const killsTop = 620
  const rowH = 68
  const rowTop = killsTop + 40

  const drawKillColumn = (list: typeof m.kills, x: number, caption: string, total: string): void => {
    ctx.fillStyle = p.dim
    ctx.font = serif(500, 20)
    ctx.letterSpacing = "2px"
    ctx.fillText(caption.toUpperCase(), x, killsTop)
    ctx.letterSpacing = "0px"
    ctx.textAlign = "right"
    ctx.fillStyle = p.gold
    ctx.font = sans(500, 17)
    ctx.fillText(total, x + killColW, killsTop)
    ctx.textAlign = "left"

    list.forEach((k, i) => {
      const y = rowTop + i * rowH
      const cx = x + 22
      const cy = y - 4
      const rad = 22
      const img = opts.images ? opts.images[k.slug] : null
      if (img) {
        const iw = (img as { width?: number }).width ?? 0
        const ih = (img as { height?: number }).height ?? 0
        const insetX = iw * 0.12
        const insetY = ih * 0.12
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, rad, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(img, insetX, insetY, iw - insetX * 2, ih - insetY * 2, cx - rad, cy - rad, rad * 2, rad * 2)
        ctx.restore()
      } else {
        ctx.fillStyle = p.panel
        ctx.beginPath()
        ctx.arc(cx, cy, rad, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = p.lineStrong
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.stroke()

      const textX = x + 52
      ctx.fillStyle = p.ink
      ctx.font = sans(500, 22)
      let label = k.label
      const maxLabel = killColW - 52 - 44
      while (ctx.measureText(label).width > maxLabel && label.length > 3) label = label.slice(0, -2)
      if (label !== k.label) label = label.trimEnd() + "…"
      ctx.fillText(label, textX, y + 6)

      ctx.textAlign = "right"
      ctx.fillStyle = p.gold
      ctx.font = serif(700, 24)
      ctx.fillText(formatKillCount(k.n), x + killColW, y + 6)
      ctx.textAlign = "left"
    })
  }

  drawKillColumn(m.kills, leftX, m.killsCaption, m.killTotalText)
  if (m.bossKills.length > 0) drawKillColumn(m.bossKills, rightX, m.bossCaption, m.bossTotalText)

  /* achievements */
  const achY = 1000
  ctx.textAlign = "center"
  ctx.fillStyle = p.gold
  ctx.font = serif(700, 36)
  ctx.fillText(m.achievementsUnlocked + " / " + m.achievementsTotal, width / 2, achY)
  ctx.fillStyle = p.dim
  ctx.font = sans(400, 16)
  ctx.fillText(m.achievementsCaption, width / 2, achY + 24)
  ctx.textAlign = "left"

  /* footer: link bottom-left, QR bottom-right */
  const footY = 1120
  ctx.strokeStyle = p.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(pad, footY)
  ctx.lineTo(width - pad, footY)
  ctx.stroke()

  const qrSize = 132
  if (m.qr && m.qr.length > 0) {
    drawQr(ctx, m.qr, width - pad - qrSize, footY + 20, qrSize, p)
  }

  ctx.fillStyle = p.ink
  ctx.font = serif(600, 19)
  ctx.fillText(m.url || m.footer, pad, footY + 62)

  ctx.fillStyle = p.faint
  ctx.font = sans(400, 15)
  ctx.fillText(m.tagline, pad, footY + 90)
  ctx.fillText(m.footer + "  ·  " + m.slotLabel + "  ·  " + m.versionLabel, pad, footY + 116)
}