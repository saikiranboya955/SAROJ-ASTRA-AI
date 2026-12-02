import { motion } from 'motion/react'
import { Search } from 'lucide-react'
import { fadeUp } from '../lib/motionVariants'
import LogoMark from './LogoMark'

const MENU_ITEMS = ['Chat', 'Documents', 'Memory', 'AI Tools', 'Settings']

export default function SystemBar() {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
      className="max-w-6xl mx-auto px-6"
    >
      <div className="liquid-glass rounded-full flex items-center justify-between px-5 py-2.5 text-[12.5px]">
        <div className="flex items-center gap-5">
          <LogoMark size={24} variant="logo" />
          <div className="hidden sm:flex items-center gap-4 text-white/45">
            {MENU_ITEMS.map((item) => (
              <span key={item} className="hover:text-white/80 transition-colors cursor-default">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Search size={14} className="text-white/40" />
          <div className="flex items-center gap-1.5 text-white/60">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d2ff] opacity-60" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00d2ff]" />
            </span>
            Online Intelligence
          </div>
        </div>
      </div>
    </motion.div>
  )
}
