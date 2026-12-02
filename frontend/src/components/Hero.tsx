import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'

export default function Hero() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { isDark } = useTheme()

  const previewSrc = isDark
    ? '/branding/workspace-preview-dark.png'
    : '/branding/workspace-preview-light.png'

  return (
    <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-app)] pt-14 pb-16 md:pt-20 md:pb-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6">
        <div className="mx-auto max-w-[740px] text-center">
          <h1 className="text-[38px] font-semibold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-[50px] lg:text-[56px]">
            Your AI Workspace. All in One Place.
          </h1>

          <p className="mx-auto mt-5 max-w-[54ch] text-[16px] leading-[1.6] text-[var(--text-secondary)] sm:text-[17.5px]">
            Chat with AI, analyze documents, search the web, and use specialized AI tools in one workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/app' : '/login')}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors"
            >
              <span>Open AI Workspace</span>
              <ArrowRight size={15} />
            </button>

            <a
              href="#features"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              Explore Features
            </a>
          </div>
        </div>

        {/* Genuine logged-in SarojAstra AI workspace screenshot */}
        <div id="workspace" className="mt-12 md:mt-14 scroll-mt-20">
          <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)]">
            <img
              src={previewSrc}
              alt="SarojAstra AI logged-in workspace showing sidebar AI tools, chat history, model selector, and grounded AI conversation"
              className="block w-full h-auto"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
