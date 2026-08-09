import LogoMark from './LogoMark'

export default function Footer() {
  return (
    <footer className="max-w-6xl mx-auto px-6 pb-10">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/5 pt-8 text-[12px] text-white/30">
        <div className="flex items-center gap-2">
          <LogoMark size={18} />
          <span>SarojAstra AI</span>
        </div>
        <p>One intelligent workspace for learning, solving, creating, and productivity.</p>
      </div>
    </footer>
  )
}
