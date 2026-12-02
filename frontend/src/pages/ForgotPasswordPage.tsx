import { useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Mail, ArrowRight, Sun, Moon, CheckCircle2, Lock, ArrowLeft } from 'lucide-react'
import LogoMark from '../components/LogoMark'
import { api } from '../lib/api'
import { getAuthErrorMessage } from '../lib/auth'
import { useTheme } from '../lib/theme'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const { isDark, toggleTheme } = useTheme()
  const reduceMotion = useReducedMotion()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setMessage(null)

    try {
      const response = await api.forgotPassword(email.trim())
      setMessage(response.message)
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Unable to process password reset request.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)] px-6 py-16">
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Sign In</span>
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
        className="w-full max-w-[420px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 sm:p-8 shadow-sm"
      >
        <div className="mb-6">
          <Link to="/" className="inline-flex items-center">
            <LogoMark size={38} variant="logo" dark={isDark} />
          </Link>
        </div>

        <h1 className="text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
          Reset password
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
          Enter your email address to receive a password reset link.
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

        {message && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-600/30 bg-emerald-500/10 p-3.5 text-[13px] text-emerald-800 dark:text-emerald-300"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            <div className="leading-snug">{message}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
              Email address
            </label>
            <div className="flex items-center gap-2.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-2.5 focus-within:border-[var(--accent)] focus-within:ring-1 focus-within:ring-[var(--accent)]">
              <Mail size={15} className="shrink-0 text-[var(--text-muted)]" />
              <input
                id="forgot-email"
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

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors active:scale-[0.99] disabled:opacity-60"
          >
            <span>{submitting ? 'Sending instructions...' : 'Send Reset Link'}</span>
            {!submitting && <ArrowRight size={15} />}
          </button>
        </form>

        <p className="mt-6 text-center text-[13.5px] text-[var(--text-secondary)]">
          Remember your password?{' '}
          <Link to="/login" className="font-semibold text-[var(--accent-text)] hover:underline">
            Back to sign in
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
