import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Lock, Sun, Moon } from 'lucide-react'
import LogoMark from '../components/LogoMark'
import { api } from '../lib/api'
import { getAuthErrorMessage } from '../lib/auth'
import { useTheme } from '../lib/theme'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      setError('Invalid or missing password reset token.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      await api.resetPassword({ token, new_password: password })
      setSuccess(true)
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Failed to reset password. The link may have expired.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)] px-6 py-16">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="absolute top-6 right-6 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
      >
        {isDark ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      <div className="w-full max-w-[420px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 sm:p-8 shadow-sm">
        <div className="mb-6">
          <Link to="/" className="inline-flex items-center">
            <LogoMark size={38} variant="logo" dark={isDark} />
          </Link>
        </div>

        <h1 className="text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">Set new password</h1>
        <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
          Enter your new password to regain access to your account.
        </p>

        {success ? (
          <div className="mt-6 space-y-4 rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">Password updated</h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Your password has been changed. You can now sign in with your new credentials.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] py-2.5 text-[13.5px] font-semibold text-white transition-colors"
            >
              Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-[13px] text-red-700 dark:text-red-300"
              >
                <Lock size={15} className="mt-0.5 shrink-0" />
                <div className="leading-snug">{error}</div>
              </div>
            )}

            <div>
              <label htmlFor="reset-password" className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
                New password
              </label>
              <div className="flex items-center gap-2.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-2.5 focus-within:border-[var(--accent)] focus-within:ring-1 focus-within:ring-[var(--accent)]">
                <Lock size={15} className="shrink-0 text-[var(--text-muted)]" />
                <input
                  id="reset-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm" className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
                Confirm new password
              </label>
              <div className="flex items-center gap-2.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-2.5 focus-within:border-[var(--accent)] focus-within:ring-1 focus-within:ring-[var(--accent)]">
                <KeyRound size={15} className="shrink-0 text-[var(--text-muted)]" />
                <input
                  id="reset-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Confirm new password"
                  className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !token}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] py-2.5 text-[14px] font-semibold text-white transition-colors disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Set New Password'}
            </button>

            <p className="mt-6 text-center text-[13.5px] text-[var(--text-secondary)]">
              <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-text)] hover:underline">
                <ArrowLeft size={13} />
                Back to sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
