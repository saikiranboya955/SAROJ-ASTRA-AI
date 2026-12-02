import { motion } from 'motion/react'

export default function ArchitectureWatermark() {
  return (
    <section id="architecture" className="relative overflow-hidden py-24 md:py-36">
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1, ease: 'easeOut' }}
        className="text-center select-none"
      >
        <h2
          className="shiny-text text-[52px] leading-[1.02] sm:text-[88px] md:text-[128px] font-bold tracking-[-0.03em]"
          style={{ filter: 'url(#c3-noise-watermark)' }}
        >
          Your Saroj.
          <br />
          Infinite Intelligence.
        </h2>
      </motion.div>
    </section>
  )
}
