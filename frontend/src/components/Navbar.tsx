import { useState } from 'react'
import { motion } from 'motion/react'
import { ChevronRight, Menu, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import LogoMark from './LogoMark'
import { navEntrance, staggerContainer, staggerItem } from '../lib/motionVariants'

const NAV_LINKS = ['AI Workspace', 'Capabilities', 'Architecture', 'Docs', 'About']

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const goToLogin = () => navigate('/login')

  return (
    <motion.header
      variants={navEntrance}
      initial="hidden"
      animate="show"
      className="relative z-20 max-w-6xl mx-auto px-6 pt-8"
    >
      <div className="flex items-center justify-between">
        {/* Left: logo + name */}
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">SarojAstra AI</span>
        </div>

        {/* Center: nav links */}
        <motion.nav
          variants={staggerContainer(0.06, 0.15)}
          initial="hidden"
          animate="show"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_LINKS.map((link) => (
            <motion.a
              key={link}
              variants={staggerItem}
              href="#"
              className="text-[13px] text-white/60 hover:text-white transition-colors duration-200"
            >
              {link}
            </motion.a>
          ))}
        </motion.nav>

        {/* Right: CTA */}
        <div className="hidden md:block">
          <button
            onClick={goToLogin}
            className="liquid-glass group flex items-center gap-1.5 rounded-full pl-4 pr-3 py-2 text-[13px] font-medium text-white hover:bg-white/5 transition-colors duration-200"
          >
            Start with SarojAstra
            <ChevronRight
              size={14}
              className="text-white/60 group-hover:translate-x-0.5 group-hover:text-white transition-all duration-200"
            />
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden liquid-glass flex items-center justify-center w-9 h-9 rounded-full text-white/80"
          aria-label="Toggle menu"
        >
          {open ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden liquid-glass mt-3 rounded-2xl p-4 flex flex-col gap-3"
        >
          {NAV_LINKS.map((link) => (
            <a key={link} href="#" className="text-[13px] text-white/70">
              {link}
            </a>
          ))}
          <button
            onClick={goToLogin}
            className="mt-1 flex items-center justify-center gap-1.5 rounded-full bg-white/10 py-2 text-[13px] font-medium"
          >
            Start with SarojAstra
            <ChevronRight size={14} />
          </button>
        </motion.div>
      )}
    </motion.header>
  )
}
