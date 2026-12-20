import { useRef } from 'react'

// Outline of the glasses, in % of the image: keeps the light sweep on the lens.
const LENS =
  'polygon(35.5% 35.2%, 46% 34.2%, 52.8% 34%, 76.3% 35.2%, 75.8% 42%, 74% 39.8%, 72.3% 42%, 52.8% 39.8%, 46.6% 37%)'

/**
 * HeroPortrait: profile photo with a living light-blue rim light.
 * raifa-profil-lueur.webp holds only the glow (on black), blended with "screen".
 */
export default function HeroPortrait() {
  const card = useRef(null)

  const handleMove = (e) => {
    const el = card.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * 100}%`)
    el.style.setProperty('--y', `${((e.clientY - r.top) / r.height) * 100}%`)
    el.style.setProperty('--on', '1')
  }
  const handleLeave = () => card.current?.style.setProperty('--on', '0')

  return (
    <div className="relative">
      {/* Halo behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[10%] -right-[22%] -top-[14%] left-[22%] animate-breathe bg-[radial-gradient(closest-side,rgba(0,194,255,0.42),transparent)]"
      />

      <div
        ref={card}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className="relative isolate aspect-[103/115] overflow-hidden rounded-[22px] border border-circuit/30 bg-[#04142e]"
      >
        <img
          src="/images/raifa-profil.webp"
          alt="Portrait de profil de Youssef Raifa avec des lunettes futuristes"
          width="1030"
          height="1150"
          fetchpriority="high"
          className="block h-full w-full object-cover"
        />
        <img
          src="/images/raifa-profil-lueur.webp"
          alt=""
          width="1030"
          height="1150"
          className="pointer-events-none absolute inset-0 h-full w-full animate-breathe object-cover mix-blend-screen"
        />

        {/* Light sweeping across the glasses */}
        <div
          aria-hidden="true"
          style={{ clipPath: LENS }}
          className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
        >
          <div className="absolute left-[80%] top-[30%] h-[16%] w-[11%] -skew-x-[18deg] animate-lens bg-gradient-to-r from-transparent via-[#8fe9ff] to-transparent" />
        </div>

        {/* Light following the cursor */}
        <div
          aria-hidden="true"
          style={{
            opacity: 'var(--on, 0)',
            background:
              'radial-gradient(circle at var(--x, 75%) var(--y, 40%), rgba(0,170,255,0.38), transparent 34%)',
          }}
          className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-500"
        />
      </div>
    </div>
  )
}
