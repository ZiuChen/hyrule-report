import type { CardModel } from "./model.js"

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1350

const ACCENT = "#7ff5d4"
const GOLD = "#ffd479"
const INK = "#eaf6f2"
const MUTED = "rgba(234,246,242,0.55)"
const FAINT = "rgba(234,246,242,0.18)"
const PANEL = "rgba(255,255,255,0.035)"

const FONT_NUM = "700 {s}px \"SF Pro Display\", \"Helvetica Neue\", Arial, sans-serif"
const FONT_UI = "500 {s}px \"SF Pro Text\", \"PingFang SC\", \"Hiragino Sans\", Arial, sans-serif"
const FONT_BOLD = "600 {s}px \"SF Pro Text\", \"PingFang SC\", \"Hiragino Sans\", Arial, sans-serif"

function font(tpl: string, size: number): string {
  return tpl.replace("{s}", String(size))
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

function background(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, "#08110f")
  g.addColorStop(0.45, "#0a1518")
  g.addColorStop(1, "#111a20")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  const glow = ctx.createRadialGradient(w * 0.82, h * 0.12, 0, w * 0.82, h * 0.12, w * 0.9)
  glow.addColorStop(0, "rgba(127,245,212,0.16)")
  glow.addColorStop(0.45, "rgba(120,200,255,0.05)")
  glow.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  ctx.translate(w * 0.9, h * 0.14)
  ctx.strokeStyle = "rgba(127,245,212,0.10)"
  for (const r of [150, 230, 330, 450]) {
    ctx.lineWidth = r === 330 ? 2 : 1
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.strokeStyle = "rgba(127,245,212,0.16)"
  ctx.lineWidth = 1
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * 150, Math.sin(a) * 150)
    ctx.lineTo(Math.cos(a) * 230, Math.sin(a) * 230)
    ctx.stroke()
  }
  ctx.restore()

  const rand = mulberry(20261212)
  ctx.fillStyle = "rgba(255,255,255,0.05)"
  for (let i = 0; i < 900; i++) {
    const x = rand() * w
    const y = rand() * h
    const s = rand() * 1.6 + 0.3
    ctx.globalAlpha = 0.35 + rand() * 0.5
    ctx.fillRect(x, y, s, s)
  }
  ctx.globalAlpha = 1
}

function drawRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, pct: number, color: string): void {
  ctx.lineCap = "round"
  ctx.lineWidth = 9
  ctx.strokeStyle = "rgba(255,255,255,0.10)"
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
  if (pct <= 0) return
  const start = -Math.PI / 2
  ctx.strokeStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 18
  ctx.beginPath()
  ctx.arc(cx, cy, r, start, start + Math.PI * 2 * pct)
  ctx.stroke()
  ctx.shadowBlur = 0
}

export function renderCard(ctx: CanvasRenderingContext2D, m: CardModel, width = CARD_WIDTH, height = CARD_HEIGHT): void {
  const pad = 76
  background(ctx, width, height)

  /* header */
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = ACCENT
  ctx.font = font(FONT_BOLD, 26)
  ctx.letterSpacing = "6px"
  ctx.fillText(m.title, pad, pad + 24)
  ctx.letterSpacing = "0px"
  ctx.fillStyle = MUTED
  ctx.font = font(FONT_UI, 19)
  ctx.fillText(m.subtitle, pad, pad + 58)

  ctx.textAlign = "right"
  ctx.fillStyle = FAINT
  ctx.font = font(FONT_UI, 18)
  ctx.fillText(m.slotLabel, width - pad, pad + 20)
  ctx.fillStyle = "rgba(127,245,212,0.75)"
  ctx.font = font(FONT_BOLD, 18)
  ctx.fillText(m.versionLabel, width - pad, pad + 48)
  ctx.textAlign = "left"

  /* hero */
  const heroY = 300
  ctx.fillStyle = MUTED
  ctx.font = font(FONT_UI, 22)
  ctx.letterSpacing = "3px"
  ctx.fillText(m.playtimeCaption.toUpperCase(), pad, heroY - 76)
  ctx.letterSpacing = "0px"
  ctx.fillStyle = INK
  ctx.font = font(FONT_NUM, 116)
  ctx.fillText(m.playtimeText, pad - 4, heroY + 26)

  if (m.hostPlaytimeText) {
    ctx.fillStyle = "rgba(255,212,121,0.8)"
    ctx.font = font(FONT_UI, 20)
    ctx.fillText(m.hostPlaytimeCaption + "  " + m.hostPlaytimeText, pad, heroY + 70)
  }

  /* score badge */
  const bx = width - pad - 190
  const by = heroY - 130
  ctx.fillStyle = PANEL
  roundRect(ctx, bx, by, 190, 150, 22)
  ctx.fill()
  ctx.strokeStyle = "rgba(127,245,212,0.20)"
  ctx.lineWidth = 1
  roundRect(ctx, bx, by, 190, 150, 22)
  ctx.stroke()
  ctx.textAlign = "center"
  ctx.fillStyle = ACCENT
  ctx.font = font(FONT_NUM, 64)
  ctx.fillText(String(m.score), bx + 95, by + 88)
  ctx.fillStyle = MUTED
  ctx.font = font(FONT_UI, 16)
  ctx.fillText(m.scoreCaption, bx + 95, by + 120)
  ctx.textAlign = "left"

  /* rings */
  const ringY = 560
  const colW = (width - pad * 2) / m.rings.length
  m.rings.forEach((ring, i) => {
    const cx = pad + colW * i + colW / 2
    const r = 42
    drawRing(ctx, cx, ringY, r, ring.pct, ring.color)
    ctx.textAlign = "center"
    ctx.fillStyle = INK
    ctx.font = font(FONT_NUM, 24)
    ctx.fillText(String(ring.have), cx, ringY + 8)
    ctx.fillStyle = MUTED
    ctx.font = font(FONT_UI, 13)
    ctx.fillText("/" + String(ring.total), cx, ringY + 28)
    ctx.fillStyle = "rgba(234,246,242,0.7)"
    ctx.font = font(FONT_UI, 16)
    ctx.fillText(ring.label, cx, ringY + 78)
  })
  ctx.textAlign = "left"

  /* kills */
  const killsTop = 720
  ctx.fillStyle = MUTED
  ctx.font = font(FONT_UI, 18)
  ctx.letterSpacing = "3px"
  ctx.fillText(m.killsCaption.toUpperCase(), pad, killsTop)
  ctx.letterSpacing = "0px"
  ctx.textAlign = "right"
  ctx.fillStyle = "rgba(127,245,212,0.85)"
  ctx.font = font(FONT_BOLD, 18)
  ctx.fillText(m.killTotalText, width - pad, killsTop)
  ctx.textAlign = "left"

  const rowH = 62
  m.kills.forEach((k, i) => {
    const y = killsTop + 38 + i * rowH
    ctx.fillStyle = INK
    ctx.font = font(FONT_BOLD, 24)
    ctx.fillText(k.label, pad, y + 8)
    const barX = pad + 340
    const barW = width - pad - 130 - barX
    ctx.fillStyle = "rgba(255,255,255,0.07)"
    roundRect(ctx, barX, y - 12, barW, 18, 9)
    ctx.fill()
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0)
    grad.addColorStop(0, "rgba(127,245,212,0.95)")
    grad.addColorStop(1, "rgba(120,200,255,0.85)")
    ctx.fillStyle = grad
    roundRect(ctx, barX, y - 12, Math.max(8, barW * k.pct), 18, 9)
    ctx.fill()
    ctx.textAlign = "right"
    ctx.fillStyle = ACCENT
    ctx.font = font(FONT_NUM, 26)
    ctx.fillText(String(k.n), width - pad, y + 8)
    ctx.textAlign = "left"
  })

  /* chips */
  const chipY = 1080
  const chipW = (width - pad * 2 - 18 * (m.chips.length - 1)) / m.chips.length
  m.chips.forEach((chip, i) => {
    const x = pad + i * (chipW + 18)
    ctx.fillStyle = PANEL
    roundRect(ctx, x, chipY, chipW, 84, 18)
    ctx.fill()
    ctx.fillStyle = MUTED
    ctx.font = font(FONT_UI, 14)
    ctx.textAlign = "center"
    ctx.fillText(chip.label.toUpperCase(), x + chipW / 2, chipY + 32)
    ctx.fillStyle = INK
    ctx.font = font(FONT_NUM, 28)
    ctx.fillText(chip.value, x + chipW / 2, chipY + 66)
    ctx.textAlign = "left"
  })

  /* achievements */
  const achY = 1224
  ctx.textAlign = "center"
  ctx.fillStyle = GOLD
  ctx.font = font(FONT_NUM, 34)
  ctx.fillText(m.achievementsUnlocked + " / " + m.achievementsTotal, width / 2 - 130, achY)
  ctx.fillStyle = MUTED
  ctx.font = font(FONT_UI, 15)
  ctx.fillText(m.achievementsCaption, width / 2 - 130, achY + 24)
  ctx.textAlign = "left"

  /* footer */
  ctx.strokeStyle = FAINT
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(pad, height - 82)
  ctx.lineTo(width - pad, height - 82)
  ctx.stroke()
  ctx.fillStyle = "rgba(234,246,242,0.42)"
  ctx.font = font(FONT_UI, 15)
  ctx.fillText(m.footer, pad, height - 50)
  ctx.textAlign = "right"
  ctx.fillStyle = "rgba(127,245,212,0.55)"
  ctx.fillText(m.privacyNote, width - pad, height - 50)
  ctx.textAlign = "left"
}
