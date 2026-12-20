import { motion } from 'framer-motion'
import SectionLabel from './SectionLabel'
import { about } from '../data/content'

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] },
  }),
}

export default function About() {
  return (
    <section id="about" className="relative mx-auto max-w-5xl px-6 py-28 md:px-12">
      <SectionLabel command="cat about.md" title="À propos" />

      <div className="grid gap-12 md:grid-cols-5">
        <motion.div
          className="md:col-span-3"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-100px' }}
        >
          {about.paragraphs.map((p, i) => (
            <motion.p
              key={i}
              custom={i}
              variants={fadeUp}
              className="mb-5 text-base leading-relaxed text-mute md:text-lg"
            >
              {p}
            </motion.p>
          ))}
        </motion.div>

        <div className="md:col-span-2">
          <div className="space-y-3">
            {about.pillars.map((pillar, i) => (
              <motion.div
                key={pillar.label}
                custom={i}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-60px' }}
                variants={fadeUp}
                whileHover={{ x: 4, borderColor: 'rgba(0,194,255,0.5)' }}
                className="group rounded-lg border border-ink-600 bg-ink-900/60 p-4 transition-colors"
              >
                <div className="flex items-baseline gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-circuit shadow-glow" />
                  <h3 className="font-display text-sm font-semibold tracking-wide text-offwhite">
                    {pillar.label}
                  </h3>
                </div>
                <p className="mt-1.5 pl-3.5 text-xs leading-relaxed text-mute">{pillar.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
