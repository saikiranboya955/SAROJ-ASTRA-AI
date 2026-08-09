import { motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { fadeUp } from '../lib/motionVariants'

export default function FinalCTA() {
  const navigate = useNavigate()

  return (
    <section className="max-w-4xl mx-auto px-6 pb-24 md:pb-32">
      <motion.div
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
        className="liquid-glass rounded-3xl px-8 py-16 md:py-20 text-center"
      >
        <h2 className="text-[32px] md:text-[46px] font-semibold tracking-[-0.02em] leading-[1.1]">
          Ask anything.
          <br />
          Build everything.
        </h2>

        <p className="mt-5 text-[15px] leading-relaxed text-white/50 max-w-md mx-auto">
          Learn, create, analyze, solve, and work with one intelligent AI workspace designed for
          the future.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => navigate('/login')}
            className="group flex items-center gap-1.5 rounded-full bg-white text-[#0c0c0c] pl-6 pr-5 py-3 text-[14px] font-semibold hover:shadow-[0_0_24px_4px_rgba(0,210,255,0.35)] transition-shadow duration-300"
          >
            Start with SarojAstra
            <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform duration-200" />
          </button>
          <button className="flex items-center gap-1.5 rounded-full liquid-glass pl-6 pr-5 py-3 text-[14px] font-medium text-white/80 hover:text-white transition-colors duration-200">
            Explore Architecture
            <ChevronRight size={15} />
          </button>
        </div>
      </motion.div>
    </section>
  )
}
