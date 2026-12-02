import { motion } from 'motion/react'
import { staggerContainer, staggerItem } from '../lib/motionVariants'

const CARDS = [
  {
    label: 'OFFLINE + ONLINE',
    text: 'Works offline when you need it. Connects to the web when freshness matters.',
  },
  {
    label: 'ONE AI WORKSPACE',
    text: 'One conversational interface for documents, code, research, productivity, and learning.',
  },
  {
    label: 'AI-NATIVE ARCHITECTURE',
    text: 'Built around local intelligence, modular AI services, and future-ready architecture.',
  },
]

export default function Experience() {
  return (
    <section id="experience" className="max-w-6xl mx-auto px-6 py-16 md:py-24">
      <motion.div
        variants={staggerContainer(0.1)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        className="grid md:grid-cols-3 gap-5"
      >
        {CARDS.map((card) => (
          <motion.div
            key={card.label}
            variants={staggerItem}
            className="liquid-glass rounded-2xl p-6 flex flex-col justify-between min-h-[190px]"
          >
            <p className="text-[15px] leading-relaxed text-white/75">{card.text}</p>
            <p className="mt-6 text-[10.5px] tracking-[0.18em] uppercase text-white/30 font-medium">
              {card.label}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}
