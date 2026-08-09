import { motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'

export default function Hero() {
  return (
    <section className="relative z-10 max-w-4xl mx-auto px-6 pt-20 pb-8 md:pt-28 md:pb-12 text-center">
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
        className="text-[11px] tracking-[0.28em] uppercase text-white/45 font-medium mb-6"
      >
        SarojAstra AI
      </motion.p>

      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut', delay: 0.2 }}
        className="text-[42px] leading-[1.06] md:text-[68px] font-semibold tracking-[-0.02em]"
      >
        One AI.
        <br />
        <span className="shiny-text" style={{ filter: 'url(#c3-noise)' }}>
          Every possibility.
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.35 }}
        className="mt-7 text-[16px] md:text-[17px] leading-relaxed text-white/55 max-w-xl mx-auto"
      >
        SarojAstra AI brings local intelligence, real-time web knowledge, memory, RAG, agents, and
        multimodal AI into one intelligent workspace.
      </motion.p>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.42 }}
        className="mt-2 text-[16px] md:text-[17px] font-medium text-white/85"
      >
        Powerful with the internet. Capable without it.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.55 }}
        className="mt-9 flex flex-col items-center gap-4"
      >
        <button className="group relative flex items-center gap-1.5 rounded-full bg-white text-[#0c0c0c] pl-6 pr-5 py-3 text-[14px] font-semibold shadow-[0_0_0_0_rgba(0,210,255,0)] hover:shadow-[0_0_24px_4px_rgba(0,210,255,0.35)] transition-shadow duration-300">
          Start with SarojAstra
          <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform duration-200" />
        </button>

        <p className="text-[12px] tracking-wide text-white/35">
          Local AI &nbsp;•&nbsp; Online Intelligence &nbsp;•&nbsp; One Workspace
        </p>
      </motion.div>
    </section>
  )
}
