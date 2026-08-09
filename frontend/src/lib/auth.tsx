import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

/**
 * Mock/dev authentication only.
 *
 * There is no backend wired up yet, so this simply remembers "the user has
 * completed the login step" for the current browser session. It intentionally
 * does NOT store or validate real credentials — swap this out for real auth
 * (e.g. a proper session/JWT check) before shipping to production.
 */

type SarojUser = {
  name: string
  email: string
  plan: 'Free Plan'
  provider: 'email' | 'google'
}

type AuthContextValue = {
  user: SarojUser | null
  isAuthenticated: boolean
  loginWithEmail: (email: string) => void
  loginWithGoogle: () => void
  logout: () => void
}

const STORAGE_KEY = 'sarojastra.session'

const AuthContext = createContext<AuthContextValue | null>(null)

function nameFromEmail(email: string) {
  const handle = email.split('@')[0] || 'Explorer'
  return handle
    .replace(/[._-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SarojUser | null>(null)

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        setUser(JSON.parse(raw))
      } catch {
        sessionStorage.removeItem(STORAGE_KEY)
      }
    }
  }, [])

  const persist = (u: SarojUser) => {
    setUser(u)
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(u))
  }

  const loginWithEmail = (email: string) => {
    persist({
      name: nameFromEmail(email || 'explorer@sarojastra.ai'),
      email: email || 'explorer@sarojastra.ai',
      plan: 'Free Plan',
      provider: 'email',
    })
  }

  const loginWithGoogle = () => {
    persist({
      name: 'Sai Kiran',
      email: 'saikiran@gmail.com',
      plan: 'Free Plan',
      provider: 'google',
    })
  }

  const logout = () => {
    setUser(null)
    sessionStorage.removeItem(STORAGE_KEY)
  }

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, loginWithEmail, loginWithGoogle, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
