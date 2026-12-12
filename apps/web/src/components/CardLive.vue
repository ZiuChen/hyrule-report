<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue"
import type { CardModel } from "@hyrule-report/card"
import Ring from "@/components/ui/Ring.vue"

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
  target.ry = (nx - 0.5) * 26
  target.rx = -(ny - 0.5) * 18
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
  transform: "rotateX(" + cur.rx.toFixed(2) + "deg) rotateY(" + cur.ry.toFixed(2) + "deg)",
  transformOrigin: "center center"
}))

const sheenStyle = computed(() => ({
  background:
    "radial-gradient(circle at " + (cur.mx * 100).toFixed(1) + "% " + (cur.my * 100).toFixed(1) + "%, rgba(255,255,255,0.16), rgba(255,255,255,0.02) 38%, transparent 62%)"
}))

const layer = (z: number) => ({ transform: "translateZ(" + z + "px)" })
</script>

<template>
  <div ref="stage" class="stage relative w-full" @pointermove="move" @pointerleave="leave" @pointerdown="move">
    <div class="card-shell" :style="{ height: H * scale + 'px' }">
      <div class="card-scaler" :style="scalerStyle">
      <div class="card3d" :style="cardStyle">
        <!-- base -->
        <div class="layer base" :style="layer(0)">
          <div class="sheen-ring" />
          <div class="noise" />
        </div>

        <!-- header -->
        <div class="layer" :style="layer(28)">
          <div class="title">{{ model.title }}</div>
          <div class="subtitle">{{ model.subtitle }}</div>
          <div class="corner">
            <div class="corner-dim">{{ model.slotLabel }}</div>
            <div class="corner-accent">{{ model.versionLabel }}</div>
          </div>
        </div>

        <!-- hero -->
        <div class="layer" :style="layer(48)">
          <div class="caption">{{ model.playtimeCaption.toUpperCase() }}</div>
          <div class="playtime">{{ model.playtimeText }}</div>
          <div v-if="model.hostPlaytimeText" class="host">{{ model.hostPlaytimeCaption }} · {{ model.hostPlaytimeText }}</div>
        </div>

        <!-- score -->
        <div class="layer" :style="layer(38)">
          <div class="score">
            <div class="score-num">{{ model.score }}</div>
            <div class="score-cap">{{ model.scoreCaption }}</div>
          </div>
        </div>

        <!-- rings -->
        <div class="layer" :style="layer(64)">
          <div class="rings">
            <div v-for="r in model.rings" :key="r.id" class="ring-cell">
              <Ring :pct="r.pct" :size="104" :stroke="9" :color="r.color" />
              <div class="ring-text">
                <span class="ring-have">{{ r.have }}</span>
                <span class="ring-total">/{{ r.total }}</span>
              </div>
              <div class="ring-label">{{ r.label }}</div>
            </div>
          </div>
        </div>

        <!-- kills -->
        <div class="layer" :style="layer(40)">
          <div class="kills-head">
            <span class="cap">{{ model.killsCaption.toUpperCase() }}</span>
            <span class="kills-total">{{ model.killTotalText }}</span>
          </div>
          <div v-for="(k, i) in model.kills" :key="k.label + i" class="kill-row" :style="{ top: 748 + i * 62 + 'px' }">
            <span class="kill-name">{{ k.label }}</span>
            <span class="kill-track"><span class="kill-fill" :style="{ width: Math.max(4, k.pct * 100) + '%' }" /></span>
            <span class="kill-n">{{ k.n }}</span>
          </div>
        </div>

        <!-- chips -->
        <div class="layer" :style="layer(34)">
          <div class="chips">
            <div v-for="c in model.chips" :key="c.label" class="chip">
              <div class="chip-label">{{ c.label.toUpperCase() }}</div>
              <div class="chip-value">{{ c.value }}</div>
            </div>
          </div>
        </div>

        <!-- achievements -->
        <div class="layer" :style="layer(30)">
          <div class="ach">
            <div class="ach-num">{{ model.achievementsUnlocked }} / {{ model.achievementsTotal }}</div>
            <div class="ach-cap">{{ model.achievementsCaption }}</div>
          </div>
        </div>

        <!-- footer -->
        <div class="layer" :style="layer(26)">
          <div class="foot-line" />
          <div class="foot-left">{{ model.footer }}</div>
          <div class="foot-right">{{ model.privacyNote }}</div>
        </div>

        <!-- sheen -->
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
  border-radius: 28px;
  overflow: hidden;
  background: linear-gradient(135deg, #08110f 0%, #0a1518 45%, #111a20 100%);
  box-shadow: 0 40px 90px -30px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.06) inset;
}
.layer { position: absolute; inset: 0; }
.base { background: radial-gradient(700px 500px at 82% 8%, rgba(127,245,212,0.16), transparent 62%); }
.noise {
  position: absolute; inset: 0; opacity: 0.5;
  background-image: radial-gradient(rgba(255,255,255,0.08) 0.5px, transparent 0.5px);
  background-size: 3px 3px; mix-blend-mode: overlay;
}
.sheen-ring {
  position: absolute; right: -160px; top: -220px; width: 900px; height: 900px; border-radius: 9999px;
  background:
    repeating-radial-gradient(circle at center, rgba(127,245,212,0.10) 0 1px, transparent 1px 92px),
    radial-gradient(circle at center, rgba(127,245,212,0.08), transparent 70%);
  mask-image: radial-gradient(circle at center, black 40%, transparent 72%);
}
.title { position: absolute; left: 76px; top: 82px; font-family: var(--font-display); font-size: 26px; letter-spacing: 6px; color: #7ff5d4; }
.subtitle { position: absolute; left: 76px; top: 120px; font-size: 19px; color: rgba(234,246,242,0.55); }
.corner { position: absolute; right: 76px; top: 80px; text-align: right; font-size: 18px; }
.corner-dim { color: rgba(234,246,242,0.2); }
.corner-accent { margin-top: 8px; color: rgba(127,245,212,0.75); font-weight: 600; }
.caption { position: absolute; left: 76px; top: 200px; font-size: 22px; letter-spacing: 3px; color: rgba(234,246,242,0.55); }
.playtime { position: absolute; left: 72px; top: 232px; font-family: var(--font-display); font-weight: 700; font-size: 116px; line-height: 1.1; color: #eaf6f2; }
.host { position: absolute; left: 76px; top: 352px; font-size: 20px; color: rgba(255,212,121,0.8); }
.score {
  position: absolute; right: 76px; top: 170px; width: 190px; height: 150px; border-radius: 22px;
  background: rgba(255,255,255,0.035); border: 1px solid rgba(127,245,212,0.2);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
}
.score-num { font-family: var(--font-display); font-weight: 700; font-size: 64px; color: #7ff5d4; }
.score-cap { font-size: 16px; color: rgba(234,246,242,0.55); }
.rings { position: absolute; left: 76px; right: 76px; top: 505px; display: grid; grid-template-columns: repeat(6, 1fr); }
.ring-cell { position: relative; display: flex; flex-direction: column; align-items: center; }
.ring-text { position: absolute; top: 30px; display: flex; flex-direction: column; align-items: center; }
.ring-have { font-family: var(--font-display); font-weight: 700; font-size: 26px; color: #eaf6f2; }
.ring-total { font-size: 13px; color: rgba(234,246,242,0.55); }
.ring-label { margin-top: 16px; font-size: 16px; color: rgba(234,246,242,0.72); }
.kills-head { position: absolute; left: 76px; right: 76px; top: 700px; display: flex; justify-content: space-between; }
.cap { font-size: 18px; letter-spacing: 3px; color: rgba(234,246,242,0.55); }
.kills-total { font-size: 18px; font-weight: 600; color: rgba(127,245,212,0.85); }
.kill-row { position: absolute; left: 76px; right: 76px; display: flex; align-items: center; gap: 16px; }
.kill-name { width: 264px; font-size: 24px; font-weight: 600; color: #eaf6f2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kill-track { flex: 1; height: 18px; border-radius: 9px; background: rgba(255,255,255,0.07); overflow: hidden; }
.kill-fill { display: block; height: 100%; border-radius: 9px; background: linear-gradient(90deg, rgba(127,245,212,0.95), rgba(120,200,255,0.85)); }
.kill-n { width: 48px; text-align: right; font-family: var(--font-display); font-weight: 700; font-size: 26px; color: #7ff5d4; }
.chips { position: absolute; left: 76px; right: 76px; top: 1060px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
.chip { height: 84px; border-radius: 18px; background: rgba(255,255,255,0.035); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
.chip-label { font-size: 14px; letter-spacing: 1px; color: rgba(234,246,242,0.5); }
.chip-value { font-family: var(--font-display); font-weight: 700; font-size: 28px; color: #eaf6f2; }
.ach { position: absolute; left: 0; right: 0; top: 1200px; text-align: center; }
.ach-num { font-family: var(--font-display); font-weight: 700; font-size: 34px; color: #ffd479; }
.ach-cap { font-size: 15px; color: rgba(234,246,242,0.55); }
.foot-line { position: absolute; left: 76px; right: 76px; top: 1244px; height: 1px; background: rgba(234,246,242,0.16); }
.foot-left { position: absolute; left: 76px; top: 1270px; font-size: 15px; color: rgba(234,246,242,0.42); }
.foot-right { position: absolute; right: 76px; top: 1270px; font-size: 15px; color: rgba(127,245,212,0.55); }
.sheen { pointer-events: none; mix-blend-mode: screen; }
</style>
