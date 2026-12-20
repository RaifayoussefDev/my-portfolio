import { useEffect, useRef } from 'react'

const FRAMES = 60 // 00 = right profile, 59 = left profile
const FRONT = 29 // frame facing the camera
const W = 720
const H = 804
const GLOW = { cols: 10, w: 240, h: 268 } // lueur.webp: one glow tile per frame
const frameUrl = (i) => `/images/tete/${String(i).padStart(2, '0')}.webp`
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

const load = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

/**
 * HeroPortrait: the head turns towards the cursor (or with the scroll on touch
 * screens) by scrubbing through a pre-rendered turn, with a breathing rim light.
 */
export default function HeroPortrait() {
  const card = useRef(null)
  const faceRef = useRef(null)
  const glowRef = useRef(null)

  useEffect(() => {
    const el = card.current
    const face = faceRef.current.getContext('2d')
    const glow = glowRef.current.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const step = touch ? 2 : 1 // half the images on phones

    let alive = true
    let raf = 0
    let frames = []
    let sheet = null
    let current = 0
    let target = 0
    let drawn = -1

    const draw = () => {
      const i = clamp(Math.round(current / step) * step, 0, FRAMES - step)
      if (i === drawn || !sheet) return
      const img = frames[i / step]
      if (img) face.drawImage(img, 0, 0, W, H)
      else if (i !== 0) return
      const { cols, w, h } = GLOW
      glow.drawImage(sheet, (i % cols) * w, Math.floor(i / cols) * h, w, h, 0, 0, w, h)
      drawn = i
    }

    const tick = () => {
      raf = 0
      current += (target - current) * 0.14
      if (Math.abs(target - current) < 0.05) current = target
      draw()
      if (current !== target) raf = requestAnimationFrame(tick)
    }
    const turnTo = (frame) => {
      target = clamp(frame, 0, FRAMES - 1)
      if (frames.length && !raf) raf = requestAnimationFrame(tick)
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
    const onScroll = () => {
      const r = el.getBoundingClientRect()
      const seen = (window.innerHeight * 0.9 - r.top) / (window.innerHeight * 0.9 + r.height * 0.4)
      turnTo(clamp(seen, 0, 1) * (FRAMES - 1))
    }

    load('/images/tete/lueur.webp')
      .then((img) => {
        if (!alive) return
        sheet = img
        draw()
        if (still) return
        if (touch) {
          window.addEventListener('scroll', onScroll, { passive: true })
          onScroll()
        } else {
          window.addEventListener('pointermove', onPointer, { passive: true })
        }
        const urls = Array.from({ length: FRAMES / step }, (_, k) => frameUrl(k * step))
        return Promise.all(urls.map(load)).then((all) => {
          if (!alive) return
          frames = all
          turnTo(target)
        })
      })
      .catch(() => {}) // the still portrait underneath stays visible

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div className="relative">
      {/* Halo behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-[14%] -inset-y-[12%] animate-breathe bg-[radial-gradient(closest-side,rgba(0,194,255,0.42),transparent)]"
      />

      <div
        ref={card}
        className="group relative isolate aspect-[720/804] overflow-hidden rounded-[22px] border border-circuit/30 bg-[#04142e]"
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

        {/* Light following the cursor */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at var(--x, 75%) var(--y, 40%), rgba(0,170,255,0.32), transparent 34%)',
          }}
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen transition-opacity duration-500 group-hover:opacity-100"
        />
      </div>
    </div>
  )
}
