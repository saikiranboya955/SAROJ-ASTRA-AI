import { useState } from 'react'
import { Search, Sun, Moon, Bell, ChevronDown, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth'

export default function WorkspaceTopBar({
  dark,
  onToggleTheme,
  model = 'Llama 3.1 8B',
}: {
  dark: boolean
  onToggleTheme: () => void
  model?: string
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const initials = (user?.name || 'S A')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-white/8 bg-[#0c0c0e]/80 px-5 backdrop-blur">
      <button className="liquid-glass flex items-center gap-2 rounded-full pl-3 pr-2.5 py-1.5 text-[12.5px] font-medium text-white/80 hover:text-white">
        <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
        {model}
        <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
          Local
        </span>
        <ChevronDown size={13} className="text-white/40" />
      </button>

      <div className="hidden md:flex items-center gap-2 rounded-full liquid-glass px-4 py-2 text-[12.5px] text-white/35 w-[280px]">
        <Search size={14} />
        <span>Search</span>
        <kbd className="ml-auto rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-white/45">Ctrl + K</kbd>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-full liquid-glass text-white/60 hover:text-white"
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button className="relative flex h-9 w-9 items-center justify-center rounded-full liquid-glass text-white/60 hover:text-white">
          <Bell size={15} />
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#EF4444] text-[9px] font-bold text-white">
            3
          </span>
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 liquid-glass"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#5B8DEF] to-[#8B5CF6] text-[11px] font-semibold text-white">
              {initials}
            </span>
            <span className="hidden sm:block text-left leading-tight">
              <span className="block text-[12px] font-medium text-white/85">
                {user?.name || 'Guest'}
              </span>
              <span className="block text-[10px] text-white/40">{user?.plan || 'Free Plan'}</span>
            </span>
            <ChevronDown size={13} className="text-white/40" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 w-44 overflow-hidden rounded-xl liquid-glass bg-[#141418] py-1.5 shadow-xl">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12.5px] text-white/70 hover:bg-white/5 hover:text-white"
              >
                <LogOut size={14} />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
