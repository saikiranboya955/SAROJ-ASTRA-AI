import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function AuthCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { refreshUser } = useAuth()

  useEffect(() => {
    const status = params.get('status')
    let cancelled = false

    if (status === 'success') {
      refreshUser().then((user) => {
        if (!cancelled) {
          navigate(user ? '/app' : '/login?oauth_error=1', { replace: true })
        }
      })
    } else {
      navigate('/login?oauth_error=1', { replace: true })
    }

    return () => {
      cancelled = true
    }
  }, [params, refreshUser, navigate])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0c0c0c] text-white/60">
      Completing sign in…
    </div>
  )
}
