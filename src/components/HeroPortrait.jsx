import { useEffect, useRef } from 'react'
import { skills } from '../data/content'
import { createLensDisplay, LENS_BOX } from '../lib/lensDisplay'

const FRAMES = 159 // 000 = right profile, 158 = turned left, towards the text
const FRONT = 90 // frame facing the camera
const W = 640
const H = 715
const GLOW = { every: 4, cols: 8, w: 240, h: 268 } // lueur.webp: one glow tile every 4 frames
const SMOOTH_TIME = 0.32 // seconds: higher = softer, slower follow
const MAX_SPEED = 170 // frames per second: the head never jumps, it always turns
const LENS_WORDS = Object.values(skills).flat().filter((s) => s.emphasis).map((s) => s.name)
const frameUrl = (i) => `/images/tete/${String(i).padStart(3, '0')}.webp`
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// Decoded up front, so drawing never waits for the browser to decode an image.
const load = async (src, width) => {
  const res = await fetch(src)
  if (!res.ok) throw new Error(`${src}: ${res.status}`)
  const blob = await res.blob()
  if (!width) return createImageBitmap(blob)
  // Smaller bitmaps on phones, to keep memory low
  return createImageBitmap(blob, { resizeWidth: width, resizeQuality: 'high' }).catch(() => createImageBitmap(blob))
}

/**
 * HeroPortrait: the head turns towards the cursor (or with the scroll on touch
 * screens) by scrubbing through a pre-rendered turn, with a breathing rim light.
 * The glasses display the main skills, or the label of the hovered [data-lens] link.
 * Neighbouring frames are cross-faded, so the turn reads as video, not as stills.
 */
export default function HeroPortrait() {
  const card = useRef(null)
  const faceRef = useRef(null)
  const glowRef = useRef(null)
  const lensRef = useRef(null)

  useEffect(() => {
    const el = card.current
    const face = faceRef.current.getContext('2d')
    const glow = glowRef.current.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const step = touch ? 2 : 1 // half the images on phones
    const last = Math.floor((FRAMES - 1) / step) * step

    let alive = true
    let raf = 0
    let frames = []
    let sheet = null
    let current = 0
    let velocity = 0
    let target = 0
    let before = 0

    const drawGlow = (tile, alpha) => {
      const { cols, w, h } = GLOW
      glow.globalAlpha = alpha
      glow.drawImage(sheet, (tile % cols) * w, Math.floor(tile / cols) * h, w, h, 0, 0, w, h)
    }
    const draw = () => {
      const p = clamp(current, 0, last)
      if (frames.length) {
        const i = Math.floor(p / step)
        const mix = p / step - i
        face.globalAlpha = 1
        face.drawImage(frames[i], 0, 0, W, H)
        if (mix > 0.01 && frames[i + 1]) {
          face.globalAlpha = mix
          face.drawImage(frames[i + 1], 0, 0, W, H)
        }
      }
      const g = p / GLOW.every
      const tile = Math.floor(g)
      drawGlow(tile, 1)
      if (g - tile > 0.01 && (tile + 1) * GLOW.every < FRAMES) drawGlow(tile + 1, g - tile)
    }

    // Critically damped spring with a speed limit, independent of the refresh rate.
    const tick = (now) => {
      const dt = clamp((now - before) / 1000, 0.001, 0.034)
      before = now
      const omega = 2 / SMOOTH_TIME
      const x = omega * dt
      const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
      const reach = MAX_SPEED * SMOOTH_TIME
      const change = clamp(current - target, -reach, reach)
      const goal = current - change
      const temp = (velocity + omega * change) * dt
      velocity = (velocity - omega * temp) * exp
      current = goal + (change + temp) * exp

      raf = 0
      if (Math.abs(target - current) < 0.02 && Math.abs(velocity) < 0.5) {
        current = target
        velocity = 0
      }
      draw()
      if (current !== target) raf = requestAnimationFrame(tick)
    }
    const turnTo = (frame) => {
      target = clamp(Math.round(frame / step) * step, 0, last) // rest on a sharp frame
      if (frames.length && !raf && target !== current) {
        before = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

    const onPointer = (e) => {
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const right = e.clientX > cx
      const reach = Math.max(right ? window.innerWidth - cx : cx, 1) * 0.85
      const amount = clamp((e.clientX - cx) / reach, -1, 1)
      turnTo(right ? FRONT - amount * FRONT : FRONT - amount * (FRAMES - 1 - FRONT))

      el.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * 100}%`)
      el.style.setProperty('--y', `${((e.clientY - r.top) / r.height) * 100}%`)
    }
    // Glasses: only animated while the portrait is on screen
    let lensRaf = 0
    let lensBefore = 0
    const lensLoop = (now) => {
      lens.draw(clamp(current, 0, last) / 2, clamp((now - lensBefore) / 1000, 0, 0.05))
      lensBefore = now
      lensRaf = requestAnimationFrame(lensLoop)
    }
    let lens = null
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(lensRaf)
      if (!entry.isIntersecting) return
      lensBefore = performance.now()
      lensRaf = requestAnimationFrame(lensLoop)
    })
    const startLens = () => {
      if (!alive) return
      lens = createLensDisplay(lensRef.current, LENS_WORDS)
      if (still) lens.draw(0, 1)
      else watcher.observe(el)
    }
    const fontReady = document.fonts?.load('700 38px "JetBrains Mono"') ?? Promise.resolve()
    fontReady.then(startLens, startLens)

    const onOver = (e) => lens?.say(e.target.closest?.('[data-lens]')?.dataset.lens)
    if (!touch) document.addEventListener('pointerover', onOver, { passive: true })

    const onScroll = () => {
      const r = el.getBoundingClientRect()
      const seen = (window.innerHeight * 0.9 - r.top) / (window.innerHeight * 0.9 + r.height * 0.4)
      turnTo(clamp(seen, 0, 1) * (FRAMES - 1))
    }

    load('/images/tete/lueur.webp')
      .then((img) => {
        if (!alive) return img.close()
        sheet = img
        draw()
        if (still) return
        if (touch) {
          window.addEventListener('scroll', onScroll, { passive: true })
          onScroll()
        } else {
          window.addEventListener('pointermove', onPointer, { passive: true })
        }
        const urls = Array.from({ length: last / step + 1 }, (_, k) => frameUrl(k * step))
        return Promise.all(urls.map((u) => load(u, touch ? 480 : 0))).then((all) => {
          if (!alive) return all.forEach((f) => f.close())
          frames = all
          turnTo(target)
        })
      })
      .catch(() => {}) // the still portrait underneath stays visible

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      cancelAnimationFrame(lensRaf)
      watcher.disconnect()
      document.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      frames.forEach((f) => f.close())
      sheet?.close()
    }
  }, [])

  return (
    <div className="relative">
      {/* Halo behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-[20%] -inset-y-[16%] animate-breathe bg-[radial-gradient(closest-side,rgba(0,170,255,0.6),transparent)]"
      />

      <div
        ref={card}
        className="group relative isolate aspect-[640/715] overflow-hidden rounded-[22px] border border-circuit/40 bg-[#04142e]"
      >
        <img
          src={frameUrl(0)}
          alt="Portrait de Youssef Raifa avec des lunettes futuristes"
          width={W}
          height={H}
          fetchpriority="high"
          className="block h-full w-full object-cover"
        />
        <canvas
          ref={faceRef}
          width={W}
          height={H}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        <canvas
          ref={glowRef}
          width={GLOW.w}
          height={GLOW.h}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full animate-breathe mix-blend-screen"
        />

        {/* Blue ambience, strongest at the edges so the face stays natural */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,transparent_38%,rgba(0,120,255,0.26)_100%)] mix-blend-screen"
        />

        {/* Text running inside the glasses */}
        <canvas
          ref={lensRef}
          width={LENS_BOX.w * LENS_BOX.scale}
          height={LENS_BOX.h * LENS_BOX.scale}
          aria-hidden="true"
          style={{ top: `${(LENS_BOX.y / H) * 100}%`, height: `${(LENS_BOX.h / H) * 100}%` }}
          className="pointer-events-none absolute left-0 w-full"
        />

        {/* Light following the cursor */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at var(--x, 75%) var(--y, 40%), rgba(0,170,255,0.4), transparent 38%)',
          }}
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen transition-opacity duration-500 group-hover:opacity-100"
        />
      </div>
    </div>
  )
}
