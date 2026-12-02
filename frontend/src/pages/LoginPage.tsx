import { useEffect, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getAuthErrorMessage, useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sun,
  Moon,
  Cpu,
  Layers,
  Globe,
  Bot,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react'
import LogoMark from '../components/LogoMark'

const WORKSPACE_HIGHLIGHTS = [
  { icon: Cpu, label: 'Hybrid Model Routing', desc: 'Switch seamlessly between local Ollama models and cloud inference.' },
  { icon: Layers, label: 'Document RAG', desc: 'Upload PDFs, DOCX, and datasets for chunked citation-backed answers.' },
  { icon: Globe, label: 'Live Web Grounding', desc: 'Augment answers with current web search results and source links.' },
  { icon: Bot, label: 'Specialized AI Tools', desc: 'Built-in code assistant, data analyzer, OCR, resume, and voice tools.' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { login } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (searchParams.get('registered') === '1') {
      setSuccessMessage('Account created successfully. Sign in with your email and password to continue.')
    }
  }, [searchParams])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccessMessage(null)
    try {
      await login(email.trim(), password)
      navigate('/app')
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Unable to sign in. Check your email and password and try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      <div className="grid min-h-[100dvh] grid-cols-1 lg:grid-cols-12">
        {/* Left: product context panel */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-10 xl:p-12">
          <div className="flex items-center justify-between">
            <Link to="/" aria-label="SarojAstra AI home" className="inline-flex items-center">
              <LogoMark size={40} variant="logo" dark={isDark} />
            </Link>
          </div>

          <div className="my-auto py-10 max-w-md space-y-8">
            <div className="space-y-3">
              <h2 className="text-[28px] font-semibold tracking-tight leading-[1.2] text-[var(--text-primary)]">
                One workspace for local and cloud intelligence.
              </h2>
              <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                Access your conversations, indexed documents, persistent memory, and specialized engineering tools in a unified interface.
              </p>
            </div>

            <div className="space-y-4 border-t border-[var(--border-subtle)] pt-6">
              {WORKSPACE_HIGHLIGHTS.map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                    <Icon size={15} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="text-[13.5px] font-medium text-[var(--text-primary)]">{label}</p>
                    <p className="text-[12.5px] leading-snug text-[var(--text-secondary)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[12px] text-[var(--text-muted)]">
            Protected by HTTP-only JWT session authentication.
          </p>
        </div>

        {/* Right: form panel */}
        <div className="relative flex flex-col justify-center lg:col-span-7 px-6 py-12 sm:px-10">
          <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Home</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto w-full max-w-[400px] pt-10"
          >
            <div className="mb-6 lg:hidden">
              <Link to="/" className="inline-flex items-center">
                <LogoMark size={38} variant="logo" dark={isDark} />
              </Link>
            </div>

            <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
              Sign in to SarojAstra AI
            </h1>
            <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
              Enter your email and password to open your workspace.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-[13px] text-red-700 dark:text-red-300"
              >
                <Lock size={15} className="mt-0.5 shrink-0" />
                <div className="leading-snug">{error}</div>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-600/30 bg-emerald-500/10 p-3.5 text-[13px] text-emerald-800 dark:text-emerald-300"
              >
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <div className="leading-snug">{successMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
                  Email address
                </label>
                <div className="flex items-center gap-2.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-2.5 focus-within:border-[var(--accent)] focus-within:ring-1 focus-within:ring-[var(--accent)]">
                  <Mail size={15} className="shrink-0 text-[var(--text-muted)]" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="login-password" className="text-[13px] font-medium text-[var(--text-primary)]">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-[12.5px] font-medium text-[var(--accent-text)] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="flex items-center gap-2.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-2.5 focus-within:border-[var(--accent)] focus-within:ring-1 focus-within:ring-[var(--accent)]">
                  <Lock size={15} className="shrink-0 text-[var(--text-muted)]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors active:scale-[0.99] disabled:opacity-60"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                {!submitting && <ArrowRight size={15} />}
              </button>
            </form>

            <p className="mt-6 text-center text-[13.5px] text-[var(--text-secondary)]">
              Do not have an account?{' '}
              <Link to="/register" className="font-semibold text-[var(--accent-text)] hover:underline">
                Create account
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
