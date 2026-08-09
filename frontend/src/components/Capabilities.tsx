import { motion } from 'motion/react'
import { staggerContainer, staggerItem } from '../lib/motionVariants'

const CAPABILITIES = [
  'Local LLM',
  'RAG',
  'Memory',
  'Web Search',
  'AI Agents',
  'Code Assistant',
  'Resume Analyzer',
  'Interview Coach',
  'Data Analytics',
  'OCR',
  'Voice AI',
  'Vision AI',
]

export default function Capabilities() {
  return (
    <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="text-center text-[13px] text-white/35 mb-8"
      >
        Everything you need in one AI workspace
      </motion.p>

      <motion.div
        variants={staggerContainer(0.05)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        className="flex flex-wrap justify-center gap-x-8 gap-y-4"
      >
        {CAPABILITIES.map((cap) => (
          <motion.span
            key={cap}
            variants={staggerItem}
            className="text-[13px] text-white/35 hover:text-white/70 transition-colors duration-200 cursor-default"
          >
            {cap}
          </motion.span>
        ))}
      </motion.div>
    </section>
  )
}
