import { useState } from 'react'
import { Menu, X, Sun, Moon } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import LogoMark from './LogoMark'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'

const NAV_LINKS = [
  { name: 'AI Workspace', href: '/#workspace', sectionId: 'workspace' },
  { name: 'Features', href: '/#features', sectionId: 'features' },
  { name: 'About', href: '/#about', sectionId: 'about' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { isDark, toggleTheme } = useTheme()

  const handleNavClick = (sectionId: string, e: React.MouseEvent) => {
    setOpen(false)
    if (location.pathname === '/') {
      e.preventDefault()
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center py-1" aria-label="SarojAstra AI home">
          <LogoMark size={38} variant="logo" dark={isDark} className="sm:hidden" />
          <LogoMark size={42} variant="logo" dark={isDark} className="hidden sm:block" />
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.name}
              href={link.href}
              onClick={(e) => handleNavClick(link.sectionId, e)}
              className="whitespace-nowrap text-[13.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {link.name}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => navigate('/app')}
              className="whitespace-nowrap rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-[13px] font-semibold text-white transition-colors"
            >
              Open Workspace
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className="whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-[13px] font-semibold text-white transition-colors"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(link.sectionId, e)}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                {link.name}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  navigate('/app')
                }}
                className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-center text-[13.5px] font-semibold text-white"
              >
                Open Workspace
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-4 py-2.5 text-center text-[13.5px] font-medium text-[var(--text-primary)]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-center text-[13.5px] font-semibold text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
