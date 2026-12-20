import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, BellRing, Check, DoorOpen, FileText, KeyRound, Play, RotateCcw, ScanLine, ShieldAlert, Truck,
} from 'lucide-react'
import SectionLabel from './SectionLabel'
import { assets, clubDay, fieldProjects, truckPlates } from '../data/fieldProjects'

const primary =
  'inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-circuit px-5 text-sm font-semibold text-ink-950 transition-colors hover:bg-[#5fdcff] disabled:cursor-default disabled:bg-ink-600 disabled:text-mute'

/* ---------- 1. Club: one automated day ---------- */

const eventIcons = { access: DoorOpen, report: FileText, reminder: BellRing, login: KeyRound, alert: ShieldAlert }

function ClubDemo() {
  const [shown, setShown] = useState(0)
  const [running, setRunning] = useState(false)
  const box = useRef(null)

  // Starts the first time the demo is on screen
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      setRunning(true)
    }, { threshold: 0.3 })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [])

  useEffect(() => {
    if (!running) return
    if (shown >= clubDay.length) {
      setRunning(false)
      return
    }
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 500 : 1100)
    return () => clearTimeout(t)
  }, [running, shown])

  const last = clubDay[Math.max(shown - 1, 0)]
  return (
    <div ref={box}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-mute">Une journée en automatique</p>
          <p className="font-mono text-3xl tabular-nums text-offwhite">{shown ? last.time : '05:59'}</p>
        </div>
        <button
          type="button"
          className={primary}
          disabled={running}
          onClick={() => {
            setShown(0)
            setRunning(true)
          }}
        >
          <RotateCcw size={15} /> Rejouer
        </button>
      </div>
      <ol className="mt-5 space-y-2" aria-live="polite">
        {clubDay.map((e, i) => {
          const Icon = eventIcons[e.kind]
          const on = i < shown
          const alert = e.kind === 'alert'
          return (
            <li
              key={e.time}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-all duration-500 ${
                on ? (alert ? 'border-[#ff5470]/50 bg-[#ff5470]/10' : 'border-circuit/35 bg-circuit/[0.07]') : 'border-ink-700 opacity-35'
              }`}
            >
              <Icon size={17} className={`shrink-0 ${on ? (alert ? 'text-[#ff7d92]' : 'text-circuit') : 'text-mute'}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-offwhite">{e.title}</p>
                <p className="text-xs text-mute">{e.detail}</p>
              </div>
              <span className="font-mono text-xs tabular-nums text-mute">{e.time}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ---------- 2. Inventory: scan real barcodes ---------- */

// Interleaved 2 of 5: digits only, so the whole encoder fits in this table
const ITF = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010']

function Barcode({ code }) {
  const bars = []
  let x = 0
  const add = (width, dark) => {
    if (dark) bars.push(<rect key={x} x={x} y="0" width={width} height="30" />)
    x += width
  }
  ;[1, 1, 1, 1].forEach((w, i) => add(w, i % 2 === 0))
  for (let i = 0; i < code.length; i += 2) {
    const a = ITF[code[i]]
    const b = ITF[code[i + 1]]
    for (let k = 0; k < 5; k++) {
      add(a[k] === '1' ? 3 : 1, true)
      add(b[k] === '1' ? 3 : 1, false)
    }
  }
  add(3, true)
  add(1, false)
  add(1, true)
  return (
    <svg viewBox={`-10 -3 ${x + 20} 36`} preserveAspectRatio="none" aria-hidden="true" shapeRendering="crispEdges" className="block h-9 w-full rounded bg-white" fill="#03102b">
      {bars}
    </svg>
  )
}

const RESULTS = {
  ok: { label: 'Présent', tone: 'text-[#34e5a0]' },
  moved: { label: 'Transféré', tone: 'text-[#ffc861]' },
  reform: { label: 'À réformer', tone: 'text-[#ff7d92]' },
}

function InventoryDemo() {
  const [scanned, setScanned] = useState([])
  const [active, setActive] = useState(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const scan = (code) => {
    if (active || scanned.includes(code)) return
    setActive(code)
    timer.current = setTimeout(() => {
      setScanned((s) => [...s, code])
      setActive(null)
    }, 650)
  }
  const next = assets.find((a) => !scanned.includes(a.code))
  const gaps = assets.filter((a) => scanned.includes(a.code) && a.result !== 'ok').length
  const done = !next

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div aria-live="polite">
          <p className="text-sm text-mute">{done ? 'Campagne terminée' : 'Touchez une étiquette pour la scanner'}</p>
          <p className="font-display text-xl font-semibold text-offwhite">
            {scanned.length} / {assets.length} biens
            <span className="ml-3 text-sm font-normal text-[#ffc861]">{gaps > 0 && `${gaps} écart${gaps > 1 ? 's' : ''}`}</span>
          </p>
        </div>
        <button type="button" className={primary} disabled={Boolean(active)} onClick={() => (done ? setScanned([]) : scan(next.code))}>
          {done ? <RotateCcw size={15} /> : <ScanLine size={15} />} {done ? 'Recommencer' : 'Scanner'}
        </button>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-ink-600">
        <div className="h-full rounded-full bg-circuit transition-[width] duration-500" style={{ width: `${(scanned.length / assets.length) * 100}%` }} />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {assets.map((a) => {
          const isDone = scanned.includes(a.code)
          const r = RESULTS[a.result]
          return (
            <button
              key={a.code}
              type="button"
              onClick={() => scan(a.code)}
              data-cursor-hover
              aria-label={`${a.name}, ${isDone ? r.label : 'scanner'}`}
              className={`rounded-lg border p-3 text-left transition-colors ${
                isDone ? 'border-circuit/35 bg-circuit/[0.07]' : 'border-ink-600 bg-ink-950/50 hover:border-circuit/60'
              }`}
            >
              <span className="relative block overflow-hidden rounded">
                <Barcode code={a.code} />
                {active === a.code && <span className="absolute inset-y-0 w-[3px] animate-laser bg-[#ff2d4f] shadow-[0_0_10px_#ff2d4f]" />}
              </span>
              <span className="mt-2 block truncate text-[13px] font-semibold text-offwhite">{a.name}</span>
              <span className="block truncate text-xs text-mute">{(isDone && a.note) || a.site}</span>
              <span className={`mt-1 block text-xs font-semibold ${isDone ? r.tone : 'text-mute'}`}>{isDone ? r.label : a.code}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- 3. Trucks: plate reading, gate and docks ---------- */

function TruckShape({ plate, highlight }) {
  return (
    <g>
      <rect x="0" y="0" width="92" height="46" rx="4" fill="#12305a" stroke="#3a6ba8" />
      <path d="M96 12h20l14 16v18H96z" fill="#1b4780" stroke="#3a6ba8" />
      <path d="M102 17h12l9 11h-21z" fill="#8fe9ff" opacity="0.75" />
      {[20, 72, 114].map((x) => (
        <g key={x}>
          <circle cx={x} cy="49" r="9" fill="#050b18" stroke="#3a6ba8" />
          <circle cx={x} cy="49" r="3" fill="#3a6ba8" />
        </g>
      ))}
      <rect x="14" y="14" width="66" height="17" rx="2" fill="#f4f7ff" />
      <text x="47" y="26.5" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#03102b">{plate}</text>
      {highlight && <rect x="9" y="9" width="76" height="27" rx="3" fill="none" stroke="#00C2FF" strokeWidth="2" />}
    </g>
  )
}

const DOCKS = 2

function TrucksDemo() {
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState('waiting') // waiting | reading | open
  const [docks, setDocks] = useState(Array(DOCKS).fill(null))
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const plateAt = (i) => truckPlates[i % truckPlates.length]
  const plate = plateAt(index)
  const free = index % DOCKS

  const enter = () => {
    if (phase !== 'waiting') return
    timers.current.forEach(clearTimeout)
    setPhase('reading')
    timers.current = [
      setTimeout(() => setPhase('open'), 1000),
      setTimeout(() => {
        setDocks((d) => d.map((v, i) => (i === free ? plate : v)))
        setIndex((n) => n + 1)
        setPhase('waiting')
      }, 2500),
    ]
  }

  const message = {
    waiting: 'Camion à la barrière',
    reading: 'Lecture de la plaque…',
    open: `${plate} : quai ${free + 1}`,
  }[phase]

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-mute">Entrée du site</p>
          <p aria-live="polite" className="font-display text-xl font-semibold text-offwhite">{message}</p>
        </div>
        <button type="button" className={primary} disabled={phase !== 'waiting'} onClick={enter}>
          <Play size={15} /> Faire entrer
        </button>
      </div>

      <svg viewBox="0 0 480 170" aria-hidden="true" className="mt-4 block w-full rounded-lg border border-ink-600 bg-[#050d1c]">
        <rect x="0" y="128" width="480" height="42" fill="#0b1830" />
        <path d="M0 149h480" stroke="#2b4a70" strokeWidth="2" strokeDasharray="18 14" />
        {/* Camera */}
        <path d="M276 128V34" stroke="#2b4a70" strokeWidth="5" />
        <rect x="246" y="24" width="36" height="18" rx="4" fill="#1d3350" stroke="#3a6ba8" />
        <circle cx="250" cy="33" r="5" fill={phase === 'reading' ? '#ff2d4f' : '#00C2FF'} />
        {phase === 'reading' && <path d="M250 33 152 88v28z" fill="#00C2FF" opacity="0.2" />}
        {/* Truck: a new key per truck, so the next one drives in from the left */}
        <g
          key={index}
          className={phase === 'open' ? '' : 'animate-truckin'}
          style={{ transform: `translateX(${phase === 'open' ? 500 : 128}px)`, transition: 'transform 1.4s cubic-bezier(.6,0,.6,1)' }}
        >
          <g transform="translate(0 76)"><TruckShape plate={plate} highlight={phase === 'reading'} /></g>
        </g>
        {/* Gate */}
        <rect x="296" y="76" width="16" height="56" rx="3" fill="#1d3350" stroke="#3a6ba8" />
        <g style={{ transform: `rotate(${phase === 'open' ? -78 : 0}deg)`, transformOrigin: '304px 88px', transition: 'transform .5s ease' }}>
          <rect x="304" y="84" width="130" height="8" rx="4" fill="#f4f7ff" />
          {[326, 366, 406].map((x) => <rect key={x} x={x} y="84" width="16" height="8" fill="#ff5470" />)}
        </g>
        <circle cx="304" cy="68" r="5" fill={phase === 'open' ? '#34e5a0' : '#ff5470'} />
      </svg>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm text-mute">File d’attente</p>
          <ol className="mt-2 space-y-1.5">
            {[1, 2, 3].map((n) => (
              <li key={index + n} className="flex items-center gap-3 rounded-md border border-ink-600 px-3 py-2 font-mono text-[13px] text-offwhite">
                <span className="text-circuit">{n}</span> {plateAt(index + n)}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <p className="text-sm text-mute">Quais</p>
          <ul className="mt-2 space-y-1.5">
            {docks.map((d, i) => (
              <li key={i} className={`flex items-center gap-3 rounded-md border px-3 py-2 font-mono text-[13px] ${d ? 'border-circuit/40 bg-circuit/[0.07] text-offwhite' : 'border-dashed border-ink-600 text-mute'}`}>
                <Truck size={15} className={d ? 'text-circuit' : ''} /> Quai {i + 1} <ArrowRight size={12} /> {d ?? 'libre'}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ---------- Section ---------- */

const demos = { club: ClubDemo, inventory: InventoryDemo, trucks: TrucksDemo }

export default function FieldProjects() {
  const [id, setId] = useState(fieldProjects[0].id)
  const project = fieldProjects.find((p) => p.id === id)
  const DemoView = demos[id]

  return (
    <section id="terrain" className="relative mx-auto max-w-6xl px-6 py-28 md:px-12">
      <SectionLabel command="ls projets/terrain" title="Projets terrain" />

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Choisir un projet">
        {fieldProjects.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === id}
            onClick={() => setId(p.id)}
            data-cursor-hover
            className={`min-h-[48px] rounded-lg border px-2 font-display text-sm font-semibold transition-colors sm:text-base ${
              p.id === id ? 'border-circuit bg-circuit/10 text-offwhite' : 'border-ink-600 text-mute hover:border-circuit/50 hover:text-offwhite'
            }`}
          >
            {p.tab}
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-8 rounded-2xl border border-circuit/25 bg-ink-900/70 p-5 sm:p-8 lg:grid-cols-[2fr_3fr] lg:gap-12 lg:p-10">
        <div>
          {project.client && <p className="mb-2 text-sm font-semibold text-circuit">{project.client}</p>}
          <h3 className="font-display text-2xl font-bold leading-tight text-offwhite md:text-3xl">{project.name}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-mute">{project.summary}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-offwhite">
            {project.points.map((pt) => (
              <li key={pt} className="flex gap-2">
                <Check size={15} className="mt-0.5 shrink-0 text-circuit" /> {pt}
              </li>
            ))}
          </ul>
          <p className="mt-6 font-mono text-xs text-mute">{project.stack.join(' · ')}</p>
        </div>
        <div className="min-w-0 lg:min-h-[470px]">
          <DemoView key={id} />
          <p className="mt-4 text-xs text-mute">Démonstration avec des données fictives.</p>
        </div>
      </div>
    </section>
  )
}
