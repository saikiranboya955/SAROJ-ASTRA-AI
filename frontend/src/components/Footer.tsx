import { Link, useLocation } from 'react-router-dom'
import LogoMark from './LogoMark'
import { useTheme } from '../lib/theme'

export default function Footer() {
  const { isDark } = useTheme()
  const location = useLocation()
  const currentYear = new Date().getFullYear()

  const scrollIfHome = (sectionId: string, e: React.MouseEvent) => {
    if (location.pathname === '/') {
      e.preventDefault()
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <footer className="bg-[var(--bg-app)] py-12">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-[var(--border-subtle)] pb-8 md:flex-row md:items-center">
          <Link to="/" className="inline-flex items-center" aria-label="SarojAstra AI home">
            <LogoMark size={38} variant="logo" dark={isDark} />
          </Link>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-[13.5px]">
            <a
              href="/#workspace"
              onClick={(e) => scrollIfHome('workspace', e)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              AI Workspace
            </a>
            <a
              href="/#features"
              onClick={(e) => scrollIfHome('features', e)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Features
            </a>
            <a
              href="/#about"
              onClick={(e) => scrollIfHome('about', e)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              About
            </a>
            <Link to="/login" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
              Sign In
            </Link>
          </nav>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 text-[12.5px] text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>© {currentYear} SarojAstra AI. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
