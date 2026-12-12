<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue"
import type { CardModel } from "@hyrule-report/card"

const props = defineProps<{ model: CardModel }>()
const W = 1080
const H = 1350
const stage = ref<HTMLElement | null>(null)
const scale = ref(0.5)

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
</script>

<template>
  <div ref="stage" class="stage relative w-full" @pointermove="move" @pointerleave="leave" @pointerdown="move">
    <div class="card-shell" :style="{ height: H * scale + 'px' }">
      <div class="card-scaler" :style="scalerStyle">
        <div class="card3d" :style="cardStyle">
          <div class="layer base" :style="layer(0)">
            <svg class="compass" viewBox="0 0 900 900" fill="none">
              <circle cx="450" cy="450" r="200" stroke="currentColor" stroke-width="1" opacity="0.55" />
              <circle cx="450" cy="450" r="300" stroke="currentColor" stroke-width="0.8" opacity="0.35" />
              <circle cx="450" cy="450" r="390" stroke="currentColor" stroke-width="0.8" stroke-dasharray="2 6" opacity="0.3" />
              <g stroke="currentColor" stroke-width="0.8" opacity="0.4">
                <path v-for="i in 60" :key="i" d="M450 250 L450 300" :transform="'rotate(' + i * 6 + ' 450 450)'" />
              </g>
            </svg>
            <div class="noise" />
          </div>

          <div class="layer" :style="layer(28)">
            <div class="title">{{ model.title }}</div>
            <div class="subtitle">{{ model.subtitle }}</div>
            <div class="corner">
              <div class="corner-dim">{{ model.slotLabel }}</div>
              <div class="corner-accent">{{ model.versionLabel }}</div>
            </div>
            <span class="br br-tl" /><span class="br br-tr" /><span class="br br-bl" /><span class="br br-br" />
          </div>

          <div class="layer" :style="layer(46)">
            <div class="caption">{{ model.playtimeCaption.toUpperCase() }}</div>
            <div class="playtime">{{ model.playtimeText }}</div>
            <div v-if="model.hostPlaytimeText" class="host">{{ model.hostPlaytimeCaption }} · {{ model.hostPlaytimeText }}</div>
            <div class="hero-rule"><span /></div>
          </div>

          <div class="layer" :style="layer(36)">
            <div class="score">
              <div class="score-num">{{ model.score }}</div>
              <div class="score-cap">{{ model.scoreCaption }}</div>
            </div>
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

          <div v-if="model.kills.length" class="layer" :style="layer(40)">
            <div class="kills-head">
              <span class="cap">{{ model.killsCaption.toUpperCase() }}</span>
              <span class="kills-total">{{ model.killTotalText }}</span>
            </div>
            <div v-for="(k, i) in model.kills" :key="k.slug" class="kill-row" :style="{ top: 770 + i * 66 + 'px' }">
              <span class="kill-ico">
                <img v-if="k.icon" :src="k.icon" alt="" loading="lazy" @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')" />
                <span v-else class="kill-dot" />
              </span>
              <span class="kill-name">{{ k.label }}</span>
              <span class="kill-track"><span class="kill-fill" :style="{ width: Math.max(4, k.pct * 100) + '%' }" /></span>
              <span class="kill-n">{{ k.n }}</span>
            </div>
          </div>

          <div class="layer" :style="layer(34)">
            <div class="chips">
              <div v-for="c in model.chips" :key="c.label" class="chip">
                <div class="chip-label">{{ c.label.toUpperCase() }}</div>
                <div class="chip-value">{{ c.value }}</div>
              </div>
            </div>
          </div>

          <div class="layer" :style="layer(30)">
            <div class="ach">
              <div class="ach-num">{{ model.achievementsUnlocked }} / {{ model.achievementsTotal }}</div>
              <div class="ach-cap">{{ model.achievementsCaption }}</div>
            </div>
          </div>

          <div class="layer" :style="layer(26)">
            <div class="foot-line" />
            <div class="foot-left">{{ model.footer }}</div>
            <div class="foot-right">{{ model.privacyNote }}</div>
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
.compass { position: absolute; right: -230px; top: -250px; width: 900px; height: 900px; }
.noise {
  position: absolute; inset: 0; opacity: 0.5;
  background-image: radial-gradient(var(--card-grain) 0.5px, transparent 0.5px);
  background-size: 3px 3px;
}

.br { position: absolute; width: 26px; height: 26px; border: 1px solid var(--color-line-strong); }
.br-tl { top: 30px; left: 30px; border-right: 0; border-bottom: 0; }
.br-tr { top: 30px; right: 30px; border-left: 0; border-bottom: 0; }
.br-bl { bottom: 30px; left: 30px; border-right: 0; border-top: 0; }
.br-br { bottom: 30px; right: 30px; border-left: 0; border-top: 0; }

.title { position: absolute; left: 74px; top: 88px; font-family: var(--font-display); font-size: 25px; letter-spacing: 7px; color: var(--color-gold); }
.subtitle { position: absolute; left: 74px; top: 122px; font-size: 18px; color: var(--color-dim); }
.corner { position: absolute; right: 74px; top: 82px; text-align: right; font-size: 17px; }
.corner-dim { color: var(--color-faint); }
.corner-accent { margin-top: 8px; color: var(--color-gold); font-weight: 500; }
.caption { position: absolute; left: 74px; top: 208px; font-family: var(--font-display); font-size: 20px; letter-spacing: 3px; color: var(--color-dim); }
.playtime { position: absolute; left: 70px; top: 232px; font-family: var(--font-display); font-weight: 700; font-size: 108px; line-height: 1.15; color: var(--color-ink); }
.host { position: absolute; left: 74px; top: 352px; font-size: 19px; color: var(--color-gold-soft); }
.hero-rule { position: absolute; left: 74px; right: 74px; top: 418px; height: 1px; background: var(--color-line); }
.hero-rule span { position: absolute; left: 0; top: -2.5px; width: 5px; height: 5px; transform: rotate(45deg); background: var(--color-gold); }
.score {
  position: absolute; right: 74px; top: 168px; width: 186px; height: 146px; border-radius: 12px;
  background: var(--color-panel); border: 1px solid var(--color-line);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
}
.score-num { font-family: var(--font-display); font-weight: 700; font-size: 60px; color: var(--color-gold); }
.score-cap { font-size: 15px; color: var(--color-dim); }
.rings { position: absolute; left: 74px; right: 74px; top: 522px; display: grid; grid-template-columns: repeat(6, 1fr); }
.ring-cell { position: relative; display: flex; flex-direction: column; align-items: center; }
.ring-svg { transform: rotate(-90deg); }
.ring-text { position: absolute; top: 26px; display: flex; flex-direction: column; align-items: center; }
.ring-have { font-family: var(--font-display); font-weight: 700; font-size: 23px; color: var(--color-ink); }
.ring-total { font-size: 12px; color: var(--color-faint); }
.ring-label { margin-top: 14px; font-size: 15px; color: var(--color-dim); }
.kills-head { position: absolute; left: 74px; right: 74px; top: 712px; display: flex; justify-content: space-between; }
.cap { font-family: var(--font-display); font-size: 17px; letter-spacing: 3px; color: var(--color-dim); }
.kills-total { font-size: 17px; color: var(--color-gold); }
.kill-row { position: absolute; left: 74px; right: 74px; display: flex; align-items: center; gap: 14px; }
.kill-ico {
  width: 42px; height: 42px; border-radius: 9999px; border: 1px solid var(--color-line-strong);
  display: flex; align-items: center; justify-content: center; overflow: hidden; background: var(--color-panel);
  flex-shrink: 0;
}
.kill-ico img { width: 100%; height: 100%; object-fit: cover; padding: 2px; }
.kill-dot { width: 6px; height: 6px; transform: rotate(45deg); background: var(--color-gold); opacity: 0.7; }
.kill-name { width: 224px; font-size: 22px; font-weight: 500; color: var(--color-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kill-track { flex: 1; height: 6px; border-radius: 3px; background: var(--color-line); position: relative; overflow: hidden; }
.kill-fill { position: absolute; inset: 0 auto 0 0; border-radius: 3px; background: linear-gradient(90deg, var(--color-gold), var(--color-gold-soft)); }
.kill-n { width: 54px; text-align: right; font-family: var(--font-display); font-weight: 700; font-size: 24px; color: var(--color-gold); }
.chips { position: absolute; left: 74px; right: 74px; top: 1082px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.chip { height: 80px; border-radius: 10px; background: var(--color-panel); border: 1px solid var(--color-line); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.chip-label { font-size: 13px; letter-spacing: 1px; color: var(--color-faint); }
.chip-value { font-family: var(--font-display); font-weight: 700; font-size: 27px; color: var(--color-ink); }
.ach { position: absolute; left: 0; right: 0; top: 1200px; text-align: center; }
.ach-num { font-family: var(--font-display); font-weight: 700; font-size: 32px; color: var(--color-gold); }
.ach-cap { font-size: 14px; color: var(--color-dim); }
.foot-line { position: absolute; left: 74px; right: 74px; top: 1272px; height: 1px; background: var(--color-line); }
.foot-left { position: absolute; left: 74px; top: 1296px; font-size: 14px; color: var(--color-faint); }
.foot-right { position: absolute; right: 74px; top: 1296px; font-size: 14px; color: var(--color-gold); }
.sheen { pointer-events: none; opacity: 0.75; }
</style>
