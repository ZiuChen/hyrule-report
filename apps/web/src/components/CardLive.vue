<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue"
import { formatKillCount, heartPath, type CardModel } from "@hyrule-report/card"

const props = defineProps<{ model: CardModel }>()
const W = 1080
const H = 1350
const stage = ref<HTMLElement | null>(null)
const scale = ref(0.5)
const HEART = heartPath()

const target = reactive({ rx: 0, ry: 0, mx: 0.5, my: 0.5, active: 0 })
const cur = reactive({ rx: 0, ry: 0, mx: 0.5, my: 0.5 })

let raf = 0
let reduced = false
let idleTimer = 0
let running = false

function loop(): void {
  cur.rx += (target.rx - cur.rx) * 0.12
  cur.ry += (target.ry - cur.ry) * 0.12
  cur.mx += (target.mx - cur.mx) * 0.12
  cur.my += (target.my - cur.my) * 0.12
  const settled =
    Math.abs(target.rx - cur.rx) < 0.002 &&
    Math.abs(target.ry - cur.ry) < 0.002 &&
    Math.abs(target.mx - cur.mx) < 0.002
  if (settled && target.active === 0) {
    running = false
    return
  }
  raf = requestAnimationFrame(loop)
}

function kick(): void {
  if (running || reduced) return
  running = true
  raf = requestAnimationFrame(loop)
}

function move(e: PointerEvent): void {
  const el = stage.value
  if (!el || reduced) return
  const r = el.getBoundingClientRect()
  const nx = (e.clientX - r.left) / r.width
  const ny = (e.clientY - r.top) / r.height
  target.mx = nx
  target.my = ny
  target.ry = (nx - 0.5) * 24
  target.rx = -(ny - 0.5) * 16
  target.active = 1
  window.clearTimeout(idleTimer)
  idleTimer = window.setTimeout(() => { target.active = 0; kick() }, 60)
  kick()
}

function leave(): void {
  target.rx = 0
  target.ry = 0
  target.mx = 0.5
  target.my = 0.5
  target.active = 0
  kick()
}

function resize(): void {
  const el = stage.value
  if (!el) return
  scale.value = el.clientWidth / W
}

onMounted(() => {
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  resize()
  window.addEventListener("resize", resize)
  kick()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.clearTimeout(idleTimer)
  window.removeEventListener("resize", resize)
})

const scalerStyle = computed(() => ({ transform: "scale(" + scale.value.toFixed(4) + ")" }))
const cardStyle = computed(() => ({
  transform: "rotateX(" + cur.rx.toFixed(2) + "deg) rotateY(" + cur.ry.toFixed(2) + "deg)"
}))
const sheenStyle = computed(() => ({
  background:
    "radial-gradient(circle at " + (cur.mx * 100).toFixed(1) + "% " + (cur.my * 100).toFixed(1) + "%, rgba(255,255,255,0.13), rgba(255,255,255,0.02) 34%, transparent 56%)"
}))

const layer = (z: number) => ({ transform: "translateZ(" + z + "px)" })

const heartList = computed(() => Array.from({ length: Math.max(0, Math.min(40, Math.round(props.model.hearts))) }, (_, i) => i))
const heartSize = computed(() => (props.model.hearts > 20 ? 22 : props.model.hearts > 10 ? 26 : 30))
const STAMINA_RINGS = [
  { r: 20, w: 9 },
  { r: 31, w: 5.5 },
  { r: 38, w: 4 }
]
const staminaRings = computed(() => {
  const total = Math.max(1, Math.min(3, Math.ceil(props.model.stamina - 0.001)))
  return STAMINA_RINGS.slice(0, total).map((ring, i) => ({
    ...ring,
    pct: Math.max(0, Math.min(1, props.model.stamina - i)),
    c: 2 * Math.PI * ring.r
  }))
})
const staminaTop = computed(() => {
  const size = props.model.hearts > 20 ? 22 : props.model.hearts > 10 ? 26 : 30
  const gap = props.model.hearts > 20 ? 5 : 7
  const rows = Math.max(1, Math.ceil(Math.min(40, Math.round(props.model.hearts)) / 10))
  return 58 + rows * (size * 0.86 + gap) + 6
})

const qrPath = computed(() => {
  const m = props.model.qr
  if (!m || m.length === 0) return ""
  let d = ""
  for (let r = 0; r < m.length; r++) {
    for (let c = 0; c < m[r].length; c++) {
      if (m[r][c]) d += "M" + c + " " + r + "h1v1h-1z"
    }
  }
  return d
})
const qrSize = computed(() => (props.model.qr ? props.model.qr.length : 1))
</script>

<template>
  <div ref="stage" class="stage relative w-full" @pointermove="move" @pointerleave="leave" @pointerdown="move">
    <div class="card-shell" :style="{ height: H * scale + 'px' }">
      <div class="card-scaler" :style="scalerStyle">
        <div class="card3d" :style="cardStyle">
          <div class="layer base" :style="layer(0)">
            <div class="noise" />
          </div>

          <!-- HUD -->
          <div class="layer" :style="layer(50)">
            <div class="hud-hearts" :style="{ gap: (heartSize > 26 ? 7 : 5) + 'px' }">
              <svg
                v-for="i in heartList" :key="i" :width="heartSize" :height="heartSize * 0.86"
                viewBox="0 0 7 6" class="heart"
              ><path :d="HEART" /></svg>
            </div>
            <svg class="hud-stamina" :style="{ top: staminaTop + 'px' }" width="84" height="84" viewBox="0 0 84 84">
              <g v-for="(ring, i) in staminaRings" :key="i">
                <circle :cx="42" :cy="42" :r="ring.r" fill="none" stroke="var(--color-line)" :stroke-width="ring.w" />
                <circle
                  v-if="ring.pct > 0"
                  :cx="42" :cy="42" :r="ring.r" fill="none"
                  stroke="var(--card-stamina)" :stroke-width="ring.w" stroke-linecap="round"
                  :stroke-dasharray="ring.c * ring.pct + ' ' + ring.c"
                  :transform="'rotate(-90 42 42)'"
                />
              </g>
            </svg>
            <div class="hud-rupees">
              <span class="rupee-ico" />
              <span class="rupee-n">{{ model.rupees }}</span>
            </div>
            <div class="medal">
              <span class="medal-letter">{{ model.gradeLetter }}</span>
            </div>
          </div>

          <!-- brand -->
          <div class="layer" :style="layer(44)">
            <div class="brand">{{ model.title.toUpperCase() }}</div>
            <div class="brand-sub">{{ model.subtitle }}</div>
          </div>

          <!-- hero -->
          <div class="layer" :style="layer(46)">
            <div class="caption">{{ model.playtimeCaption.toUpperCase() }}</div>
            <div class="playtime">{{ model.playtimeText }}</div>
            <div v-if="model.hostPlaytimeText" class="host">{{ model.hostPlaytimeCaption }} · {{ model.hostPlaytimeText }}</div>
            <div class="hero-rule"><span /></div>
          </div>

          <div class="layer" :style="layer(62)">
            <div class="rings">
              <div v-for="r in model.rings" :key="r.id" class="ring-cell">
                <svg width="86" height="86" viewBox="0 0 86 86" class="ring-svg">
                  <circle cx="43" cy="43" r="40" fill="none" stroke="var(--color-line-strong)" stroke-width="1" stroke-dasharray="1 4" />
                  <circle
                    cx="43" cy="43" r="40" fill="none" :stroke="r.color" stroke-width="6" stroke-linecap="round"
                    :stroke-dasharray="2 * Math.PI * 40 * r.pct + ' ' + 2 * Math.PI * 40"
                  />
                </svg>
                <div class="ring-text">
                  <span class="ring-have">{{ r.have }}</span>
                  <span class="ring-total">/ {{ r.total }}</span>
                </div>
                <div class="ring-label">{{ r.label }}</div>
              </div>
            </div>
          </div>

          <div class="layer" :style="layer(40)">
            <div class="kill-col" style="left: 74px">
              <div class="kills-head">
                <span class="cap">{{ model.killsCaption.toUpperCase() }}</span>
                <span class="kills-total">{{ model.killTotalText }}</span>
              </div>
              <div v-for="(k, i) in model.kills" :key="k.slug" class="kill-row" :style="{ top: 52 + i * 68 + 'px' }">
                <span class="kill-ico">
                  <img v-if="k.icon" :src="k.icon" alt="" loading="lazy" @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')" />
                  <span v-else class="kill-dot" />
                </span>
                <span class="kill-name">{{ k.label }}</span>
                <span class="kill-n">{{ formatKillCount(k.n) }}</span>
              </div>
            </div>

            <div v-if="model.bossKills.length" class="kill-col" style="left: 566px">
              <div class="kills-head">
                <span class="cap">{{ model.bossCaption.toUpperCase() }}</span>
                <span class="kills-total">{{ model.bossTotalText }}</span>
              </div>
              <div v-for="(k, i) in model.bossKills" :key="k.slug" class="kill-row" :style="{ top: 52 + i * 68 + 'px' }">
                <span class="kill-ico">
                  <img v-if="k.icon" :src="k.icon" alt="" loading="lazy" @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')" />
                  <span v-else class="kill-dot" />
                </span>
                <span class="kill-name">{{ k.label }}</span>
                <span class="kill-n">{{ k.n }}</span>
              </div>
            </div>
          </div>

          <div class="layer" :style="layer(30)">
            <div class="ach">
              <div class="ach-num">{{ model.achievementsUnlocked }} / {{ model.achievementsTotal }}</div>
              <div class="ach-cap">{{ model.achievementsCaption }}</div>
            </div>
          </div>

          <!-- footer: link + QR -->
          <div class="layer" :style="layer(26)">
            <div class="foot-line" />
            <div class="foot-url">{{ model.url || model.footer }}</div>
            <div class="foot-note">{{ model.tagline }}</div>
            <div class="foot-brand">{{ model.footer }} · {{ model.slotLabel }} · {{ model.versionLabel }}</div>
            <svg v-if="model.qr" class="qr" :viewBox="'-2 -2 ' + (qrSize + 4) + ' ' + (qrSize + 4)" :width="132" :height="132">
              <path :d="qrPath" fill="var(--color-ink)" />
            </svg>
          </div>

          <div class="layer sheen" :style="{ ...layer(96), ...sheenStyle }" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stage { width: 100%; }
.card-shell { position: relative; width: 100%; perspective: 1700px; }
.card-scaler { position: absolute; top: 0; left: 0; width: 1080px; height: 1350px; transform-origin: 0 0; transform-style: preserve-3d; }
.card3d {
  position: absolute; inset: 0;
  transform-style: preserve-3d;
  border-radius: 18px;
  overflow: hidden;
  background: var(--card-bg);
  box-shadow: var(--card-shadow), 0 0 0 1px var(--color-line) inset;
}
.layer { position: absolute; inset: 0; }
.base { color: var(--color-gold); }
.noise {
  position: absolute; inset: 0; opacity: 0.5;
  background-image: radial-gradient(var(--card-grain) 0.5px, transparent 0.5px);
  background-size: 3px 3px;
}

.hud-hearts { position: absolute; left: 74px; top: 58px; display: flex; flex-wrap: wrap; width: 372px; row-gap: 6px; }
.heart { fill: var(--card-heart); }
.hud-stamina { position: absolute; left: 74px; }
.medal {
  position: absolute; right: 74px; top: 64px; width: 116px; height: 116px; border-radius: 9999px;
  background: var(--color-panel); border: 1px solid var(--color-line-strong);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 0 0 16px transparent, 0 0 0 1px transparent;
}
.medal::before {
  content: ""; position: absolute; inset: -17px; border-radius: 9999px; border: 1px dashed var(--color-line);
}
.medal::after {
  content: ""; position: absolute; inset: -35px; border-radius: 9999px; border: 1px solid var(--color-line);
}
.medal-letter { font-family: var(--font-display); font-weight: 700; font-size: 54px; color: var(--color-gold); line-height: 1; }
.medal-letter:where(:first-letter) { letter-spacing: 0; }
.stamina-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; background: var(--card-stamina); }
.seg { position: absolute; top: 0; bottom: 0; width: 1px; background: rgba(0,0,0,0.25); }
.seg.s1 { left: 33.33%; }
.seg.s2 { left: 66.66%; }
.hud-rupees { position: absolute; right: 252px; top: 100px; display: flex; align-items: center; gap: 12px; }
.rupee-ico { width: 20px; height: 28px; background: var(--card-rupee); clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }
.rupee-n { font-family: var(--font-display); font-weight: 700; font-size: 34px; color: var(--color-ink); line-height: 1; }

.brand { position: absolute; left: 0; right: 0; top: 60px; text-align: center; font-family: var(--font-display); font-size: 22px; letter-spacing: 6px; color: var(--color-gold); }
.brand-sub { position: absolute; left: 0; right: 0; top: 94px; text-align: center; font-size: 15px; color: var(--color-dim); }

.caption { position: absolute; left: 74px; top: 190px; font-family: var(--font-display); font-size: 24px; letter-spacing: 3px; color: var(--color-dim); }
.playtime { position: absolute; left: 70px; top: 212px; font-family: var(--font-display); font-weight: 700; font-size: 96px; line-height: 1.1; color: var(--color-ink); }
.host { position: absolute; left: 74px; top: 328px; font-size: 19px; color: var(--color-gold-soft); }
.hero-rule { position: absolute; left: 74px; right: 74px; top: 380px; height: 1px; background: var(--color-line); }
.hero-rule span { position: absolute; left: 0; top: -2.5px; width: 5px; height: 5px; transform: rotate(45deg); background: var(--color-gold); }

.rings { position: absolute; left: 74px; right: 74px; top: 436px; display: grid; grid-template-columns: repeat(6, 1fr); }
.ring-cell { position: relative; display: flex; flex-direction: column; align-items: center; }
.ring-svg { transform: rotate(-90deg); }
.ring-text { position: absolute; top: 24px; display: flex; flex-direction: column; align-items: center; }
.ring-have { font-family: var(--font-display); font-weight: 700; font-size: 25px; color: var(--color-ink); }
.ring-total { font-size: 14px; color: var(--color-faint); }
.ring-label { margin-top: 16px; font-size: 19px; color: var(--color-dim); }

.kill-col { position: absolute; top: 604px; width: 440px; }
.kills-head { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; }
.cap { font-family: var(--font-display); font-size: 20px; letter-spacing: 2px; color: var(--color-dim); }
.kills-total { font-size: 20px; color: var(--color-gold); }
.kill-row { position: absolute; left: 0; right: 0; display: flex; align-items: center; gap: 12px; }
.kill-ico {
  width: 48px; height: 48px; border-radius: 9999px; border: 1px solid var(--color-line-strong);
  display: flex; align-items: center; justify-content: center; overflow: hidden; background: var(--color-panel);
  flex-shrink: 0;
}
.kill-ico img { width: 100%; height: 100%; object-fit: cover; transform: scale(1.3); }
.kill-dot { width: 8px; height: 8px; transform: rotate(45deg); background: var(--color-gold); opacity: 0.7; }
.kill-name { flex: 1; min-width: 0; font-size: 22px; font-weight: 500; color: var(--color-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kill-n { width: 44px; text-align: right; font-family: var(--font-display); font-weight: 700; font-size: 24px; color: var(--color-gold); }

.ach { position: absolute; left: 0; right: 0; top: 962px; text-align: center; }
.ach-num { font-family: var(--font-display); font-weight: 700; font-size: 36px; color: var(--color-gold); }
.ach-cap { font-size: 16px; color: var(--color-dim); }

.foot-line { position: absolute; left: 74px; right: 74px; top: 1120px; height: 1px; background: var(--color-line); }
.foot-url { position: absolute; left: 74px; top: 1146px; font-family: var(--font-display); font-size: 19px; font-weight: 600; color: var(--color-ink); }
.foot-note { position: absolute; left: 74px; top: 1178px; font-size: 15px; color: var(--color-faint); }
.foot-brand { position: absolute; left: 74px; top: 1204px; font-size: 15px; color: var(--color-faint); }
.qr { position: absolute; right: 74px; top: 1140px; }
.sheen { pointer-events: none; opacity: 0.75; }
</style>