import { useState, useRef, useEffect } from 'react'
import {
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  User as UserIcon,
  Settings as SettingsIcon,
  Check,
  Sparkles,
  Menu,
  Search,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { api, type AIStatus, type ModelInfo } from '../../lib/api'

export default function WorkspaceTopBar({
  dark,
  onToggleTheme,
  onNavigate,
  onOpenSearch,
  onToggleSidebar,
  aiStatus,
  activeView,
  selectedModel,
  onSelectModel,
}: {
  dark: boolean
  onToggleTheme: () => void
  onNavigate?: (id: string) => void
  onOpenSearch?: () => void
  onToggleSidebar?: () => void
  aiStatus?: AIStatus | null
  activeView?: string
  selectedModel: string | null
  onSelectModel: (model: string | null) => void
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null)
  const [loadingModels, setLoadingModels] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const modelMenuRef = useRef<HTMLDivElement>(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const isOnline = aiStatus?.internet_connected ?? true
  const isConnected = aiStatus?.connected ?? false

  useEffect(() => {
    if (!modelMenuOpen || modelInfo) return
    setLoadingModels(true)
    api
      .listAiModels()
      .then(setModelInfo)
      .catch(() => { })
      .finally(() => setLoadingModels(false))
  }, [modelMenuOpen, modelInfo])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false)
      }
    }
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false)
        setModelMenuOpen(false)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenSearch?.()
      }
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', keyHandler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', keyHandler)
    }
  }, [onOpenSearch])

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = async () => {
    setUserMenuOpen(false)
    await logout()
    navigate('/')
  }

  const displayModel = selectedModel
    ? selectedModel.length > 24
      ? selectedModel.slice(0, 24) + '...'
      : selectedModel
    : 'Auto Router'

  return (
    <header className="relative z-40 flex h-[56px] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-4">
      {/* Left: mobile drawer toggle + current view title */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] lg:hidden"
          aria-label="Toggle sidebar"
        >
          <Menu size={18} />
        </button>

        <span className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
          {viewLabel(activeView || 'chat')}
        </span>
      </div>

      {/* Center: model selector */}
      <div className="relative flex items-center" ref={modelMenuRef}>
        <button
          type="button"
          onClick={() => setModelMenuOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
          aria-label="Select model"
          aria-expanded={modelMenuOpen}
        >
          <Sparkles size={13} className="text-[var(--accent-text)]" />
          <span className="max-w-[140px] truncate sm:max-w-none">{displayModel}</span>
          <ChevronDown size={12} className="text-[var(--text-muted)]" />
        </button>

        {modelMenuOpen && (
          <div className="absolute left-1/2 top-full z-50 mt-1.5 max-h-[380px] w-72 -translate-x-1/2 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-1.5 text-[var(--text-primary)] shadow-[var(--shadow-lg)]">
            {loadingModels ? (
              <div className="flex items-center gap-2 px-4 py-3 text-[12.5px] text-[var(--text-secondary)]">
                <RefreshCw size={13} className="animate-spin" />
                <span>Loading models...</span>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectModel(null)
                    setModelMenuOpen(false)
                  }}
                  className="flex w-full items-center justify-between px-4 py-2 text-left text-[12.5px] hover:bg-[var(--bg-subtle)]"
                >
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Auto Router</span>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Selects optimal model by task category
                    </p>
                  </div>
                  {selectedModel === null && <Check size={14} className="text-[var(--accent-text)]" />}
                </button>

                {modelInfo && modelInfo.cloud_models.length > 0 && (
                  <>
                    <div className="mx-3 my-1.5 border-t border-[var(--border-subtle)]" />
                    <p className="px-4 pb-1 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Cloud Models
                    </p>
                    {modelInfo.cloud_models.map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => {
                          onSelectModel(m)
                          setModelMenuOpen(false)
                        }}
                        className="flex w-full items-center justify-between px-4 py-1.5 text-left text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="truncate">{m}</span>
                        {selectedModel === m && <Check size={14} className="shrink-0 text-[var(--accent-text)]" />}
                      </button>
                    ))}
                  </>
                )}

                {modelInfo && modelInfo.ollama_models.length > 0 && (
                  <>
                    <div className="mx-3 my-1.5 border-t border-[var(--border-subtle)]" />
                    <p className="px-4 pb-1 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Local (Ollama)
                    </p>
                    {modelInfo.ollama_models.map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => {
                          onSelectModel(m)
                          setModelMenuOpen(false)
                        }}
                        className="flex w-full items-center justify-between px-4 py-1.5 text-left text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="truncate">{m}</span>
                        {selectedModel === m && <Check size={14} className="shrink-0 text-[var(--accent-text)]" />}
                      </button>
                    ))}
                  </>
                )}

                {modelInfo && modelInfo.cloud_models.length === 0 && modelInfo.ollama_models.length === 0 && (
                  <div className="flex items-center gap-2 px-4 py-3 text-[12px] text-[var(--text-secondary)]">
                    <AlertCircle size={13} />
                    <span>No models available. Check backend configuration.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: status + search + theme + user menu */}
      <div className="flex items-center gap-1.5">
        <div
          className={`flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-[11.5px] font-medium ${isOnline && isConnected ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
            }`}
          title={isOnline ? (isConnected ? 'AI connected' : 'AI unavailable') : 'Offline'}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${isOnline && isConnected ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
              }`}
          />
          <span className="hidden sm:inline">
            {isOnline && isConnected ? 'Online' : isOnline ? 'Limited' : 'Offline'}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden md:flex items-center rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors"
          aria-label="Global search"
          title="Search (Ctrl+K)"
        >
          <Search size={16} />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
            aria-label="User menu"
            aria-expanded={userMenuOpen}
          >
            {initials}
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-1 text-[var(--text-primary)] shadow-[var(--shadow-lg)]">
              <div className="border-b border-[var(--border-subtle)] px-3.5 py-2.5">
                <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                  {user?.name || 'User'}
                </p>
                <p className="truncate text-[11.5px] text-[var(--text-secondary)]">{user?.email}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false)
                  onNavigate?.('profile')
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <UserIcon size={14} />
                <span>Profile</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false)
                  onNavigate?.('settings')
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <SettingsIcon size={14} />
                <span>Settings</span>
              </button>

              <div className="mx-2 my-1 border-t border-[var(--border-subtle)]" />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[12.5px] font-medium text-[var(--status-error)] hover:bg-red-500/10"
              >
                <LogOut size={14} />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export { WorkspaceTopBar }

function viewLabel(view: string) {
  const labels: Record<string, string> = {
    chat: 'AI Chat',
    dashboard: 'Workspace Overview',
    workshop: 'AI Tools Suite',
    'ai-workspace': 'AI Tools Suite',
    rag: 'Documents & RAG',
    resume: 'Resume Analyzer',
    interview: 'Interview Coach',
    youtube: 'YouTube Summarizer',
    code: 'Code Assistant',
    image: 'Image Analyzer',
    ocr: 'OCR Engine',
    data: 'Data Analyzer',
    notes: 'Notes',
    email: 'Email Generator',
    voice: 'Voice Assistant',
    prompts: 'Prompt Library',
    memory: 'Memory',
    history: 'Chat History',
    'image-gen': 'Image Generation',
    profile: 'Profile',
    settings: 'Settings',
  }
  return labels[view] || view
}
