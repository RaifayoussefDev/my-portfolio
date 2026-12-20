import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Camera, Check, CreditCard, Dumbbell, DoorOpen, ScanLine, ShieldCheck, Smartphone, X } from 'lucide-react'
import SectionLabel from './SectionLabel'
import { accessShowcase } from '../data/access'
import { encodeQr } from '../lib/qr'
import { createToken, PERIOD, verifyToken } from '../lib/accessToken'

const CHECK_LABELS = {
  signature: 'Signature HMAC-SHA256',
  fresh: 'QR récent',
  device: 'Téléphone enregistré',
  paid: 'Abonnement à jour',
}

const SCENARIOS = [
  { id: 'valid', label: 'Scanner le QR', icon: ScanLine },
  { id: 'replay', label: 'Capture d’écran', icon: Camera, reason: 'QR expiré : la capture ne sert plus à rien.' },
  { id: 'device', label: 'Autre téléphone', icon: Smartphone, reason: 'Ce téléphone n’est pas celui du membre.' },
  { id: 'unpaid', label: 'Impayé', icon: CreditCard, reason: 'L’abonnement n’est pas réglé.' },
]
const TOKEN_OPTIONS = { replay: { age: 6 }, device: { device: 'C91B' } }

const cardIcons = { mobile: ShieldCheck, gymbase: Dumbbell, access: DoorOpen }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function QrCode({ token }) {
  const path = useMemo(() => {
    if (!token) return ''
    return encodeQr(token)
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
      .join('')
  }, [token])
  return (
    <svg
      viewBox="-3 -3 35 35"
      role="img"
      aria-label="QR code d’accès de démonstration"
      shapeRendering="crispEdges"
      className="block w-full rounded-xl bg-white"
    >
      <path d={path} fill="#03102b" />
    </svg>
  )
}

function Turnstile({ status }) {
  const open = status === 'granted'
  const light = { granted: '#34e5a0', denied: '#ff5470', checking: '#ffffff' }[status] ?? '#00C2FF'
  const fade = { transition: 'fill .3s, stroke .3s' }
  const move = (dx) => ({
    transform: `translateX(${open ? dx : 0}px)`,
    transition: 'transform .7s cubic-bezier(.16,1,.3,1)',
  })
  return (
    <svg viewBox="0 0 320 220" aria-hidden="true" className="block w-full">
      <defs>
        <linearGradient id="gate-post" x1="0" x2="1">
          <stop offset="0" stopColor="#0c1a2e" />
          <stop offset="0.5" stopColor="#1d3350" />
          <stop offset="1" stopColor="#0a1626" />
        </linearGradient>
        <clipPath id="gate-gap">
          <rect x="72" y="40" width="176" height="150" />
        </clipPath>
      </defs>
      <ellipse cx="160" cy="198" rx="140" ry="12" fill={light} opacity="0.14" style={fade} />
      <g clipPath="url(#gate-gap)">
        {[[72, -90], [163, 90]].map(([x, dx]) => (
          <g key={x} style={move(dx)}>
            <rect
              x={x} y="66" width="85" height="112" rx="6"
              fill={light} fillOpacity="0.13" stroke={light} strokeOpacity="0.7" style={fade}
            />
          </g>
        ))}
      </g>
      {[28, 248].map((x) => (
        <g key={x}>
          <rect x={x} y="42" width="44" height="154" rx="10" fill="url(#gate-post)" stroke="#2b4a70" />
          <rect x={x + 8} y="54" width="28" height="4" rx="2" fill={light} style={{ ...fade, filter: `drop-shadow(0 0 6px ${light})` }} />
        </g>
      ))}
      <rect x="36" y="76" width="28" height="28" rx="6" fill="#03102b" stroke={light} style={fade} />
      <path d="M42 90h16" stroke={light} strokeWidth="2" style={fade} />
      {open && (
        <path d="M146 122h28m-10-10 10 10-10 10" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {status === 'denied' && (
        <path d="M149 111l22 22m0-22-22 22" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
      )}
    </svg>
  )
}

function Phone({ token, left, scanning }) {
  return (
    <div className="mx-auto w-[220px] rounded-[34px] border border-[#2b4a70] bg-[#050d1c] p-2.5 shadow-glowLg">
      <div className="rounded-[26px] bg-gradient-to-b from-[#0b2547] to-[#061226] px-4 pb-5 pt-4">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-circuit/50">
            <img
              src="/images/tete/090.webp"
              alt=""
              loading="lazy"
              className="h-full w-full scale-[1.5] object-cover object-[50%_30%]"
            />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="font-display text-sm font-semibold text-offwhite">Pass membre</div>
            <div className="mt-0.5 text-[11px] text-[#a9bad6]">Démonstration</div>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-xl">
          <QrCode token={token} />
          {scanning && (
            <span className="absolute inset-x-0 h-10 animate-scanline bg-gradient-to-b from-transparent via-circuit/60 to-transparent" />
          )}
        </div>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-circuit transition-[width] duration-1000 ease-linear"
            style={{ width: `${(Math.max(left, 0) / PERIOD) * 100}%` }}
          />
        </div>
        <p className="mt-2 text-center font-mono text-[11px] tabular-nums text-[#a9bad6]">
          Nouveau QR dans {Math.max(left, 0)} s
        </p>
      </div>
    </div>
  )
}

function Demo() {
  const [token, setToken] = useState('')
  const [left, setLeft] = useState(PERIOD)
  const [status, setStatus] = useState('idle') // idle | checking | granted | denied
  const [checks, setChecks] = useState([])
  const [scenario, setScenario] = useState(null)
  const run = useRef(0)

  const renew = useCallback(async () => {
    setLeft(PERIOD)
    setToken(await createToken())
  }, [])

  useEffect(() => {
    renew()
    const timer = setInterval(() => setLeft((s) => s - 1), 1000)
    return () => {
      clearInterval(timer)
      run.current++
    }
  }, [renew])
  useEffect(() => {
    if (left <= 0) renew()
  }, [left, renew])

  const scan = async (s) => {
    const id = ++run.current
    const stale = () => run.current !== id
    setScenario(s)
    setStatus('checking')
    setChecks([])
    const result = await verifyToken(await createToken(TOKEN_OPTIONS[s.id]), { paid: s.id !== 'unpaid' })
    for (let i = 1; i <= result.checks.length; i++) {
      await wait(330)
      if (stale()) return
      setChecks(result.checks.slice(0, i))
    }
    await wait(200)
    if (stale()) return
    setStatus(result.granted ? 'granted' : 'denied')
    if (result.granted) renew() // a used QR is replaced at once
    await wait(5000)
    if (stale()) return
    setStatus('idle')
    setChecks([])
  }

  const [title, detail] = {
    idle: ['Prêt à scanner', 'Essayez de passer, ou de tricher.'],
    checking: ['Vérification…', ''],
    granted: ['Accès autorisé', 'Le tourniquet s’ouvre et le QR est renouvelé.'],
    denied: ['Accès refusé', scenario?.reason],
  }[status]
  const tone = { granted: 'text-[#34e5a0]', denied: 'text-[#ff7d92]' }[status] ?? 'text-offwhite'

  return (
    <div className="grid items-center gap-8 p-5 sm:p-8 md:grid-cols-[220px_1fr] md:gap-12 md:p-12">
      <Phone token={token} left={left} scanning={status === 'checking'} />

      <div className="min-w-0">
        <div className="grid items-center gap-5 sm:grid-cols-2">
          <Turnstile status={status} />
          <div className="min-h-[184px]">
            <p aria-live="polite" className={`font-display text-2xl font-semibold ${tone}`}>{title}</p>
            <p className="mt-1 min-h-[20px] text-sm text-mute">{detail}</p>
            <ul className="mt-3 space-y-1.5 font-mono text-xs">
              {checks.map((c) => (
                <li key={c.id} className={`flex items-center gap-2 ${c.ok ? 'text-offwhite' : 'text-[#ff7d92]'}`}>
                  {c.ok ? <Check size={14} className="shrink-0 text-[#34e5a0]" /> : <X size={14} className="shrink-0" />}
                  {CHECK_LABELS[c.id]}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => scan(s)}
              data-cursor-hover
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-md px-2 text-[13px] font-semibold transition-colors ${
                i === 0
                  ? 'bg-circuit text-ink-950 hover:bg-[#5fdcff]'
                  : 'border border-ink-600 text-offwhite hover:border-circuit/60 hover:bg-ink-800'
              }`}
            >
              <s.icon size={15} className="shrink-0" /> {s.label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-mute">
          La signature et les contrôles s’exécutent vraiment, dans votre navigateur. En production, la clé reste côté serveur.
        </p>
      </div>
    </div>
  )
}

export default function AccessDemo() {
  return (
    <section id="securite" className="relative mx-auto max-w-6xl px-6 py-28 md:px-12">
      <SectionLabel command="run --demo controle-acces" title="Accès & sécurité" />

      <div className="relative overflow-hidden rounded-2xl border border-circuit/25 bg-ink-900/70">
        <div className="pointer-events-none absolute -top-32 right-0 h-72 w-72 rounded-full bg-circuit/15 blur-[100px]" />
        <div className="relative">
          <Demo />
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {accessShowcase.map((card, i) => {
          const Icon = cardIcons[card.id]
          return (
            <motion.article
              key={card.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col rounded-xl border border-ink-600 bg-ink-900/60 p-6"
            >
              <Icon size={20} className="text-circuit" />
              <h3 className="mt-4 font-display text-lg font-semibold text-offwhite">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{card.detail}</p>
              <ul className="mb-5 mt-4 space-y-2 text-sm text-offwhite">
                {card.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <Check size={15} className="mt-0.5 shrink-0 text-circuit" /> {p}
                  </li>
                ))}
              </ul>
              <p className="mt-auto font-mono text-[11px] text-mute">{card.stack}</p>
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}
