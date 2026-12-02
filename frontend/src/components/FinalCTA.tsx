import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function FinalCTA() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  return (
    <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-24">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-app)] p-7 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-[60ch]">
            <h2 className="text-[26px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[34px]">
              Start working in SarojAstra AI
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Create an account or sign in to access AI chat, document RAG, live web search, and all workspace tools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/app' : '/register')}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors"
            >
              <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight size={15} />
            </button>
            <Link
              to="/docs"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              Read Documentation
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
