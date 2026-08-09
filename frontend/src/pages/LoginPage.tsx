import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { useNavigate, Link } from 'react-router-dom'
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
} from 'lucide-react'
import LogoMark from '../components/LogoMark'
import NoiseFilters from '../components/NoiseFilters'
import { useAuth } from '../lib/auth'

const FEATURE_STRIP = [
  { icon: Cpu, label: 'Local LLMs', sub: 'Ollama' },
  { icon: Layers, label: 'RAG', sub: 'Vector Search' },
  { icon: Globe, label: 'Web Search', sub: 'Real-time' },
  { icon: Bot, label: 'AI Agents', sub: 'Intelligent' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const { loginWithEmail, loginWithGoogle } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [dark, setDark] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    // Mock/dev auth — no backend wired yet. See src/lib/auth.tsx.
    loginWithEmail(email)
    setTimeout(() => navigate('/app'), 300)
  }

  const handleGoogle = () => {
    setSubmitting(true)
    loginWithGoogle()
    setTimeout(() => navigate('/app'), 300)
  }

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden ${
        dark ? 'bg-[#0c0c0c] text-white' : 'bg-[#f5f4f8] text-[#0c0c0c]'
      }`}
    >
      <NoiseFilters />

      <div className="relative z-10 grid min-h-screen grid-cols-1 lg:grid-cols-2">
        {/* Left: brand / atmosphere panel */}
        <div className="relative hidden lg:flex items-center justify-center overflow-hidden border-r border-white/5">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(60% 55% at 30% 35%, rgba(139,92,246,0.28), transparent 60%), radial-gradient(50% 45% at 70% 70%, rgba(91,141,239,0.22), transparent 60%)',
            }}
          />
          <div className="absolute inset-0 bg-[#0c0c0c]" style={{ opacity: dark ? 0.55 : 0 }} />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="relative z-10 flex flex-col items-center gap-8 px-10 text-center"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, ease: 'easeOut', delay: 0.1 }}
              className="drop-shadow-[0_0_60px_rgba(139,92,246,0.45)]"
            >
              <LogoMark size={168} />
            </motion.div>

            <div className="space-y-3 max-w-sm">
              <p className="text-[11px] tracking-[0.28em] uppercase text-white/45 font-medium">
                SarojAstra AI
              </p>
              <h2 className="text-[28px] font-semibold tracking-[-0.02em] leading-tight text-white">
                Local intelligence.
                <br />
                Global reach.
              </h2>
              <p className="text-[13.5px] leading-relaxed text-white/45">
                One workspace for local LLMs, RAG, memory, web search, and agents — online or off.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full liquid-glass px-4 py-2 text-[11px] text-white/50">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d2ff] opacity-60" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00d2ff]" />
              </span>
              Trusted by builders exploring AI-native workflows
            </div>
          </motion.div>
        </div>

        {/* Right: form panel */}
        <div className="relative flex items-center justify-center px-6 py-16 sm:px-10">
          <button
            onClick={() => setDark((v) => !v)}
            aria-label="Toggle theme"
            className={`absolute top-6 right-6 flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              dark ? 'liquid-glass text-white/70' : 'bg-black/5 text-black/60'
            }`}
          >
            {dark ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="w-full max-w-[420px]"
          >
            {/* mobile-only brand mark */}
            <div className="mb-8 flex items-center gap-2.5 lg:hidden">
              <LogoMark size={30} />
              <span className="text-[15px] font-semibold tracking-tight">SarojAstra AI</span>
            </div>

            <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em]">
              Welcome Back <span aria-hidden>👋</span>
            </h1>
            <p className={`mt-2 text-[14px] ${dark ? 'text-white/45' : 'text-black/45'}`}>
              Login to continue to SarojAstra AI
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium text-white/70">
                  <span className={dark ? 'text-white/70' : 'text-black/60'}>Email Address</span>
                </label>
                <div
                  className={`flex items-center gap-2.5 rounded-xl px-4 py-3 ${
                    dark ? 'liquid-glass' : 'bg-white border border-black/10'
                  }`}
                >
                  <Mail size={16} className={dark ? 'text-white/35' : 'text-black/30'} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className={`w-full bg-transparent text-[13.5px] outline-none placeholder:text-white/30 ${
                      dark ? 'text-white placeholder:text-white/30' : 'text-black placeholder:text-black/30'
                    }`}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className={`text-[12.5px] font-medium ${dark ? 'text-white/70' : 'text-black/60'}`}>
                    Password
                  </label>
                  <a href="#" className="text-[12.5px] font-medium text-[#8B7CF6] hover:text-[#A78BFA]">
                    Forgot Password?
                  </a>
                </div>
                <div
                  className={`flex items-center gap-2.5 rounded-xl px-4 py-3 ${
                    dark ? 'liquid-glass' : 'bg-white border border-black/10'
                  }`}
                >
                  <Lock size={16} className={dark ? 'text-white/35' : 'text-black/30'} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full bg-transparent text-[13.5px] outline-none ${
                      dark ? 'text-white placeholder:text-white/30' : 'text-black placeholder:text-black/30'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className={dark ? 'text-white/35 hover:text-white/60' : 'text-black/30 hover:text-black/50'}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B8DEF] to-[#8B5CF6] py-3.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Login'}
                {!submitting && (
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-black/10'}`} />
              <span className={`text-[11px] uppercase tracking-wider ${dark ? 'text-white/35' : 'text-black/35'}`}>
                Or
              </span>
              <div className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-black/10'}`} />
            </div>

            <button
              onClick={handleGoogle}
              disabled={submitting}
              className={`flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-[13.5px] font-semibold transition-colors disabled:opacity-60 ${
                dark ? 'bg-white text-[#0c0c0c] hover:bg-white/90' : 'bg-white border border-black/10 hover:bg-black/5'
              }`}
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <p className={`mt-6 text-center text-[13px] ${dark ? 'text-white/45' : 'text-black/45'}`}>
              Don't have an account?{' '}
              <Link to="/login" className="font-medium text-[#8B7CF6] hover:text-[#A78BFA]">
                Sign up
              </Link>
            </p>

            <div
              className={`mt-8 grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4 ${
                dark ? 'liquid-glass' : 'bg-white border border-black/10'
              }`}
            >
              {FEATURE_STRIP.map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      dark ? 'bg-white/5 text-[#8B7CF6]' : 'bg-black/5 text-[#7C3AED]'
                    }`}
                  >
                    <Icon size={15} />
                  </div>
                  <div>
                    <p className="text-[11.5px] font-medium leading-tight">{label}</p>
                    <p className={`text-[10.5px] ${dark ? 'text-white/35' : 'text-black/35'}`}>{sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20.4H24v7.2h11.3C33.7 32.1 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.1-5.1C33.9 5.6 29.2 3.6 24 3.6 12.9 3.6 3.9 12.6 3.9 23.7S12.9 43.8 24 43.8c11 0 20.4-8 20.4-20.1 0-1.1-.1-2.2-.3-3.2Z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.1 5.9 4.3C13.8 15 18.5 12 24 12c3.1 0 5.9 1.2 8 3.1l5.1-5.1C33.9 6.6 29.2 4.6 24 4.6c-7.6 0-14.2 4.3-17.7 10.6Z"
        transform="translate(0 -1)"
      />
      <path
        fill="#4CAF50"
        d="M24 43.8c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.2-7.2 2.2-5.3 0-9.7-3.6-11.3-8.4l-6.1 4.7C9.7 39.4 16.3 43.8 24 43.8Z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20.4H24v7.2h11.3c-.8 2.3-2.3 4.3-4.2 5.7l6.2 5.2C40.5 35.8 44.4 30.2 44.4 23.7c0-1.1-.1-2.2-.3-3.2Z"
      />
    </svg>
  )
}
