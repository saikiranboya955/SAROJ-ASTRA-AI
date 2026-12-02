import { motion } from 'motion/react'
import BackgroundVideo from './BackgroundVideo'
import GuideLines from './GuideLines'
import NoiseFilters from './NoiseFilters'

const SPARKLES = [
  { top: '15%', left: '20%', size: 4, delay: 0, duration: 4, color: 'rgba(0, 210, 255, 0.6)' },
  { top: '25%', left: '75%', size: 5, delay: 1.2, duration: 5, color: 'rgba(139, 92, 246, 0.6)' },
  { top: '65%', left: '15%', size: 3, delay: 2.1, duration: 4.5, color: 'rgba(91, 141, 239, 0.5)' },
  { top: '70%', left: '80%', size: 4, delay: 0.8, duration: 6, color: 'rgba(167, 139, 250, 0.6)' },
  { top: '45%', left: '50%', size: 3, delay: 3.0, duration: 5.5, color: 'rgba(0, 210, 255, 0.4)' },
]

export default function AuthAmbientBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <NoiseFilters />
      <BackgroundVideo />
      <GuideLines />

      {/* Soft pulse light gradients */}
      <motion.div
        animate={{
          opacity: [0.3, 0.55, 0.3],
          scale: [1, 1.08, 1],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-32 -left-32 w-[550px] h-[550px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, rgba(0,210,255,0.06) 50%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />

      <motion.div
        animate={{
          opacity: [0.25, 0.45, 0.25],
          scale: [1, 1.05, 1],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute -bottom-40 -right-40 w-[600px] h-[600px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(91,141,239,0.16) 0%, rgba(139,92,246,0.08) 50%, transparent 70%)',
          filter: 'blur(70px)',
        }}
      />

      {/* Neural-node particles & glowing sparkles */}
      {SPARKLES.map((s, idx) => (
        <motion.div
          key={idx}
          initial={{ opacity: 0.2, scale: 0.8 }}
          animate={{
            opacity: [0.2, 0.85, 0.2],
            scale: [0.8, 1.3, 0.8],
            y: [0, -12, 0],
          }}
          transition={{
            duration: s.duration,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: s.delay,
          }}
          className="absolute rounded-full"
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            backgroundColor: s.color,
            boxShadow: `0 0 ${s.size * 3}px ${s.color}`,
          }}
        />
      ))}
    </div>
  )
}
