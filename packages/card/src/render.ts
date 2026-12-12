import type { CardModel } from "./model.js"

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
    panel: "rgba(242,233,216,0.045)"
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
    panel: "rgba(255,253,246,0.6)"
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

  // compass
  ctx.save()
  ctx.translate(w * 0.88, h * 0.12)
  ctx.strokeStyle = p.line
  for (const r of [140, 220, 320, 430]) {
    ctx.lineWidth = r === 320 ? 1.4 : 0.8
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.lineWidth = 0.8
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const inner = i % 5 === 0 ? 140 : 152
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner)
    ctx.lineTo(Math.cos(a) * 220, Math.sin(a) * 220)
    ctx.stroke()
  }
  ctx.restore()

  // grain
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

function drawRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, pct: number, color: string, p: Palette): void {
  ctx.lineWidth = 1
  ctx.strokeStyle = p.line
  ctx.setLineDash([1, 4])
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  if (pct <= 0) return
  ctx.lineCap = "round"
  ctx.lineWidth = 6
  ctx.strokeStyle = color
  const start = -Math.PI / 2
  ctx.beginPath()
  ctx.arc(cx, cy, r, start, start + Math.PI * 2 * pct)
  ctx.stroke()
}

export interface RenderOptions {
  theme?: Theme
  images?: (CanvasImageSource | null | undefined)[]
}

export function renderCard(ctx: CanvasRenderingContext2D, m: CardModel, width = CARD_WIDTH, height = CARD_HEIGHT, opts: RenderOptions = {}): void {
  const p = PALETTES[opts.theme ?? "dark"]
  const pad = 74
  background(ctx, width, height, p)
  cornerBrackets(ctx, width, height, 30, p)

  ctx.textBaseline = "alphabetic"

  /* header */
  ctx.fillStyle = p.gold
  ctx.font = serif(600, 25)
  ctx.letterSpacing = "7px"
  ctx.fillText(m.title, pad, pad + 22)
  ctx.letterSpacing = "0px"

  ctx.fillStyle = p.dim
  ctx.font = sans(400, 18)
  ctx.fillText(m.subtitle, pad, pad + 54)

  ctx.textAlign = "right"
  ctx.fillStyle = p.faint
  ctx.font = sans(400, 17)
  ctx.fillText(m.slotLabel, width - pad, pad + 18)
  ctx.fillStyle = p.gold
  ctx.font = sans(500, 17)
  ctx.fillText(m.versionLabel, width - pad, pad + 44)
  ctx.textAlign = "left"

  /* hero */
  const heroY = 300
  ctx.fillStyle = p.dim
  ctx.font = serif(500, 20)
  ctx.letterSpacing = "3px"
  ctx.fillText(m.playtimeCaption.toUpperCase(), pad, heroY - 74)
  ctx.letterSpacing = "0px"

  ctx.fillStyle = p.ink
  ctx.font = serif(700, 108)
  ctx.fillText(m.playtimeText, pad - 4, heroY + 22)

  if (m.hostPlaytimeText) {
    ctx.fillStyle = p.goldSoft
    ctx.font = sans(400, 19)
    ctx.fillText(m.hostPlaytimeCaption + " · " + m.hostPlaytimeText, pad, heroY + 66)
  }

  /* rule under the hero */
  const ruleY = heroY + 118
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

  /* score */
  const bx = width - pad - 186
  const by = heroY - 132
  ctx.fillStyle = p.panel
  roundRect(ctx, bx, by, 186, 146, 12)
  ctx.fill()
  ctx.strokeStyle = p.line
  ctx.lineWidth = 1
  roundRect(ctx, bx, by, 186, 146, 12)
  ctx.stroke()
  ctx.textAlign = "center"
  ctx.fillStyle = p.gold
  ctx.font = serif(700, 60)
  ctx.fillText(String(m.score), bx + 93, by + 86)
  ctx.fillStyle = p.dim
  ctx.font = sans(400, 15)
  ctx.fillText(m.scoreCaption, bx + 93, by + 116)
  ctx.textAlign = "left"

  /* rings */
  const ringY = 566
  const colW = (width - pad * 2) / m.rings.length
  m.rings.forEach((ring, i) => {
    const cx = pad + colW * i + colW / 2
    const r = 40
    drawRing(ctx, cx, ringY, r, ring.pct, ring.color, p)
    ctx.textAlign = "center"
    ctx.fillStyle = p.ink
    ctx.font = serif(700, 23)
    ctx.fillText(String(ring.have), cx, ringY + 6)
    ctx.fillStyle = p.faint
    ctx.font = sans(400, 12)
    ctx.fillText("/" + String(ring.total), cx, ringY + 25)
    ctx.fillStyle = p.dim
    ctx.font = sans(400, 15)
    ctx.fillText(ring.label, cx, ringY + 74)
  })
  ctx.textAlign = "left"

  /* kills */
  if (m.kills.length > 0) {
  const killsTop = 730
  ctx.fillStyle = p.dim
  ctx.font = serif(500, 17)
  ctx.letterSpacing = "3px"
  ctx.fillText(m.killsCaption.toUpperCase(), pad, killsTop)
  ctx.letterSpacing = "0px"
  ctx.textAlign = "right"
  ctx.fillStyle = p.gold
  ctx.font = sans(500, 17)
  ctx.fillText(m.killTotalText, width - pad, killsTop)
  ctx.textAlign = "left"

  const rowH = 66
  m.kills.forEach((k, i) => {
    const y = killsTop + 40 + i * rowH
    const cx = pad + 21
    const cy = y - 4
    const r = 21
    const img = opts.images ? opts.images[i] : null
    if (img) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2)
      ctx.restore()
    } else {
      ctx.fillStyle = p.panel
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = p.lineStrong
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()

    const textX = pad + 56
    ctx.fillStyle = p.ink
    ctx.font = sans(500, 22)
    let label = k.label
    const maxLabel = 224
    while (ctx.measureText(label).width > maxLabel && label.length > 3) {
      label = label.slice(0, -2)
    }
    if (label !== k.label) label = label.trimEnd() + "…"
    ctx.fillText(label, textX, y + 6)

    const barX = pad + 306
    const barW = width - pad - 122 - barX
    ctx.fillStyle = p.line
    roundRect(ctx, barX, y - 6, barW, 6, 3)
    ctx.fill()
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0)
    grad.addColorStop(0, p.gold)
    grad.addColorStop(1, p.goldSoft)
    ctx.fillStyle = grad
    roundRect(ctx, barX, y - 6, Math.max(8, barW * k.pct), 6, 3)
    ctx.fill()

    ctx.textAlign = "right"
    ctx.fillStyle = p.gold
    ctx.font = serif(700, 24)
    ctx.fillText(String(k.n), width - pad, y + 6)
    ctx.textAlign = "left"
  })
  }

  /* chips */
  const chipY = 1082
  const chipW = (width - pad * 2 - 14 * (m.chips.length - 1)) / m.chips.length
  m.chips.forEach((chip, i) => {
    const x = pad + i * (chipW + 14)
    ctx.fillStyle = p.panel
    roundRect(ctx, x, chipY, chipW, 80, 10)
    ctx.fill()
    ctx.strokeStyle = p.line
    ctx.lineWidth = 1
    roundRect(ctx, x, chipY, chipW, 80, 10)
    ctx.stroke()
    ctx.textAlign = "center"
    ctx.fillStyle = p.faint
    ctx.font = sans(400, 13)
    ctx.fillText(chip.label.toUpperCase(), x + chipW / 2, chipY + 30)
    ctx.fillStyle = p.ink
    ctx.font = serif(700, 27)
    ctx.fillText(chip.value, x + chipW / 2, chipY + 62)
    ctx.textAlign = "left"
  })

  /* achievements */
  const achY = 1226
  ctx.textAlign = "center"
  ctx.fillStyle = p.gold
  ctx.font = serif(700, 32)
  ctx.fillText(m.achievementsUnlocked + " / " + m.achievementsTotal, width / 2 - 120, achY)
  ctx.fillStyle = p.dim
  ctx.font = sans(400, 14)
  ctx.fillText(m.achievementsCaption, width / 2 - 120, achY + 22)
  ctx.textAlign = "left"

  /* footer */
  ctx.strokeStyle = p.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(pad, height - 78)
  ctx.lineTo(width - pad, height - 78)
  ctx.stroke()
  ctx.fillStyle = p.faint
  ctx.font = sans(400, 14)
  ctx.fillText(m.footer, pad, height - 46)
  ctx.textAlign = "right"
  ctx.fillStyle = p.gold
  ctx.font = sans(400, 14)
  ctx.fillText(m.privacyNote, width - pad, height - 46)
  ctx.textAlign = "left"
}
