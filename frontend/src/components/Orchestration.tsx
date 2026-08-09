import { motion } from 'motion/react'
import { Cpu, FileSearch, Globe, Wrench } from 'lucide-react'
import { fadeUp } from '../lib/motionVariants'

const CHIPS = ['Local LLM', 'RAG', 'Web Search', 'Memory', 'AI Agents']

const ROUTES = [
  { icon: Cpu, label: 'Local AI', items: ['General questions', 'Code generation'] },
  { icon: FileSearch, label: 'RAG', items: ['2 documents', 'Knowledge retrieval'] },
  { icon: Globe, label: 'Web', items: ['Latest information', 'Live search'] },
  { icon: Wrench, label: 'Tools', items: ['Resume', 'Analytics', 'Interview'] },
]

export default function Orchestration() {
  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-28 grid md:grid-cols-2 gap-14 items-center">
      {/* Left column */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
      >
        <div className="flex items-center gap-3 mb-5">
          <span className="text-[11px] tracking-[0.24em] uppercase text-white/40 font-medium">
            Orchestration
          </span>
          <span className="text-[10.5px] px-2 py-0.5 rounded-full liquid-glass text-white/60">
            AI-native
          </span>
        </div>

        <h2 className="text-[32px] md:text-[42px] font-semibold tracking-[-0.02em] leading-[1.12]">
          Ask once.
          <br />
          Let SarojAstra handle the rest.
        </h2>

        <p className="mt-5 text-[15px] leading-relaxed text-white/50 max-w-md">
          SarojAstra intelligently determines whether your request needs local AI, RAG, memory,
          web search, or specialized AI tools.
        </p>

        <div className="mt-7 flex flex-wrap gap-2">
          {CHIPS.map((chip) => (
            <span
              key={chip}
              className="liquid-glass rounded-full px-3.5 py-1.5 text-[12px] text-white/65"
            >
              {chip}
            </span>
          ))}
        </div>
      </motion.div>

      {/* Right column — routing card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="liquid-glass rounded-2xl p-6"
      >
        <p className="text-[12px] text-white/45 mb-5">Today · AI requests intelligently routed</p>

        <div className="grid grid-cols-2 gap-3">
          {ROUTES.map(({ icon: Icon, label, items }) => (
            <div key={label} className="rounded-xl border border-white/5 bg-white/[0.02] p-3.5">
              <div className="flex items-center gap-2 mb-2.5">
                <Icon size={14} className="text-[#00d2ff]" />
                <span className="text-[12.5px] font-medium">{label}</span>
              </div>
              <div className="space-y-1">
                {items.map((item) => (
                  <p key={item} className="text-[11px] text-white/40">
                    {item}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  )
}
