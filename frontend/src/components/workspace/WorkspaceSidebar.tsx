import { useState, useRef, useEffect } from 'react'
import {
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Pencil,
  Check,
  X,
  Brain,
  History,
  Settings,
  User,
  AudioLines,
  Loader2,
  MoreHorizontal,
  FileText,
  Code2,
  Image as ImageIcon,
  ScanText,
  BarChart3,
  UserSearch,
  Mic2,
  Youtube,
  StickyNote,
  Mail,
  Sparkles,
  Pin,
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import LogoMark from '../LogoMark'
import type { Conversation } from '../../lib/api'
import { useAuth } from '../../lib/auth'

const PINNED_STORAGE_KEY = 'sarojastra_pinned_conversations'

function loadPinnedIds(): number[] {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : []
  } catch {
    return []
  }
}

export const AI_TOOLS: Array<{ id: string; label: string; icon: React.ElementType }> = [
  { id: 'rag', label: 'Documents & RAG', icon: FileText },
  { id: 'code', label: 'Code Assistant', icon: Code2 },
  { id: 'data', label: 'Data Analyzer', icon: BarChart3 },
  { id: 'image', label: 'Image Analyzer', icon: ImageIcon },
  { id: 'image-gen', label: 'Image Generation', icon: Sparkles },
  { id: 'ocr', label: 'OCR', icon: ScanText },
  { id: 'resume', label: 'Resume Analyzer', icon: UserSearch },
  { id: 'interview', label: 'Interview Coach', icon: Mic2 },
  { id: 'youtube', label: 'YouTube Summarizer', icon: Youtube },
  { id: 'email', label: 'Email Generator', icon: Mail },
  { id: 'voice', label: 'Voice Assistant', icon: AudioLines },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'prompts', label: 'Prompt Library', icon: Sparkles },
  { id: 'memory', label: 'Memory', icon: Brain },
]

export default function WorkspaceSidebar({
  dark = false,
  active,
  onNavigate,
  conversations = [],
  selectedConversationId,
  onSelectConversation,
  onCreateConversation,
  onDeleteConversation,
  onRenameConversation,
  loadingConversations = false,
  onOpenSearch,
  onCloseMobile,
}: {
  dark?: boolean
  active: string
  onNavigate: (id: string) => void
  conversations?: Conversation[]
  selectedConversationId?: number | null
  onSelectConversation?: (id: number) => void
  onCreateConversation?: () => void
  onDeleteConversation?: (id: number) => void
  onRenameConversation?: (id: number, title: string) => void
  loadingConversations?: boolean
  onOpenSearch?: () => void
  onCloseMobile?: () => void
}) {
  const [toolsExpanded, setToolsExpanded] = useState(true)
  const [renamingId, setRenamingId] = useState<number | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [pinnedIds, setPinnedIds] = useState<number[]>(loadPinnedIds)
  const renameInputRef = useRef<HTMLInputElement>(null)
  const { user } = useAuth()

  useEffect(() => {
    if (renamingId !== null) {
      renameInputRef.current?.focus()
      renameInputRef.current?.select()
    }
  }, [renamingId])

  const togglePin = (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next))
      } catch { }
      return next
    })
  }

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation()
    setRenamingId(conv.id)
    setRenameValue(conv.title)
  }

  const commitRename = (id: number) => {
    const trimmed = renameValue.trim()
    if (trimmed && trimmed !== conversations.find((c) => c.id === id)?.title) {
      onRenameConversation?.(id, trimmed)
    }
    setRenamingId(null)
  }

  const cancelRename = () => {
    setRenamingId(null)
  }

  const filteredConversations = (
    searchQuery.trim()
      ? conversations.filter((c) => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
      : conversations
  )
    .slice()
    .sort((a, b) => {
      const aPinned = pinnedIds.includes(a.id) ? 1 : 0
      const bPinned = pinnedIds.includes(b.id) ? 1 : 0
      return bPinned - aPinned
    })

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <aside
      aria-label="Workspace navigation"
      className="flex h-full w-[276px] shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-[var(--text-primary)]"
      style={{ minHeight: 0 }}
    >
      {/* TOP: Prominent branding + New Chat + Search */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center rounded-md py-0.5 text-left focus-visible:outline-none"
            title="Go to Workspace Dashboard"
          >
            <LogoMark size={40} variant="logo" dark={dark} />
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onCreateConversation}
            id="new-chat-btn"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3 py-2 text-[13px] font-semibold text-white transition-colors"
          >
            <Plus size={15} />
            <span>New Chat</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            title="Dashboard Overview"
            aria-label="Dashboard Overview"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${active === 'dashboard'
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
          >
            <LayoutDashboard size={15} />
          </button>
        </div>

        {/* Search input + Ctrl+K button */}
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
          <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
            aria-label="Filter chat history"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Clear filter"
            >
              <X size={13} />
            </button>
          ) : (
            onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                title="Global Search (Ctrl+K)"
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Ctrl+K
              </button>
            )
          )}
        </div>
      </div>

      {/* AI TOOLS: Dedicated, always-accessible section directly below Search */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] px-3 py-2.5">
        <div className="mb-1.5 flex items-center justify-between px-1.5">
          <button
            type="button"
            onClick={() => setToolsExpanded((v) => !v)}
            aria-expanded={toolsExpanded}
            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {toolsExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>AI Tools</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('workshop')}
            className={`text-[11px] font-medium transition-colors ${active === 'workshop' || active === 'ai-workspace'
              ? 'text-[var(--accent-text)] font-semibold'
              : 'text-[var(--accent-text)] hover:underline'
              }`}
          >
            All Tools
          </button>
        </div>

        {toolsExpanded && (
          <nav
            aria-label="AI Tools"
            className="max-h-[224px] space-y-0.5 overflow-y-auto pr-1 pb-1"
          >
            {AI_TOOLS.map((tool) => {
              const Icon = tool.icon
              const isSelected = active === tool.id
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigate(tool.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${isSelected
                    ? 'bg-[var(--sidebar-item-active)] font-semibold text-[var(--accent-text)]'
                    : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-primary)]'
                    }`}
                >
                  <Icon
                    size={14}
                    className={`shrink-0 ${isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'}`}
                  />
                  <span className="truncate">{tool.label}</span>
                </button>
              )
            })}
          </nav>
        )}
      </div>

      {/* CHAT HISTORY: Completely separate, independently scrollable section */}
      <div className="flex min-h-0 flex-1 flex-col px-3 py-2.5">
        <div className="mb-1.5 flex shrink-0 items-center justify-between px-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            Chat History
          </span>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            title="Full Conversation History"
            className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${active === 'history'
              ? 'text-[var(--accent-text)] font-semibold'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
          >
            <History size={11} />
            <span>Manage</span>
          </button>
        </div>

        <div className="flex-1 space-y-0.5 overflow-y-auto pr-1">
          {loadingConversations && (
            <div className="flex items-center gap-2 px-2 py-3 text-[12.5px] text-[var(--text-secondary)]">
              <Loader2 size={14} className="animate-spin text-[var(--accent-text)]" />
              <span>Loading conversations...</span>
            </div>
          )}

          {!loadingConversations && filteredConversations.length === 0 && (
            <p className="px-2 py-3 text-[12.5px] text-[var(--text-muted)]">
              {searchQuery ? 'No matching conversations' : 'No conversations yet'}
            </p>
          )}

          {filteredConversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              conv={conv}
              isActive={active === 'chat' && selectedConversationId === conv.id}
              isPinned={pinnedIds.includes(conv.id)}
              isRenaming={renamingId === conv.id}
              renameValue={renameValue}
              renameInputRef={renameInputRef}
              onSelect={() => onSelectConversation?.(conv.id)}
              onTogglePin={(e) => togglePin(conv.id, e)}
              onDelete={(e) => {
                e.stopPropagation()
                onDeleteConversation?.(conv.id)
              }}
              onStartRename={(e) => startRename(conv, e)}
              onRenameChange={(v) => setRenameValue(v)}
              onCommitRename={() => commitRename(conv.id)}
              onCancelRename={cancelRename}
            />
          ))}
        </div>
      </div>

      {/* BOTTOM: User account + Settings & Profile */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-[var(--text-primary)]">
              {user?.name || 'User'}
            </p>
            <p className="truncate text-[11px] text-[var(--text-secondary)]">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`rounded-lg p-1.5 transition-colors ${active === 'settings'
              ? 'bg-[var(--sidebar-item-active)] text-[var(--accent-text)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-primary)]'
              }`}
            aria-label="Settings"
            title="Settings"
          >
            <Settings size={15} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className={`rounded-lg p-1.5 transition-colors ${active === 'profile'
              ? 'bg-[var(--sidebar-item-active)] text-[var(--accent-text)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-primary)]'
              }`}
            aria-label="Profile"
            title="Profile"
          >
            <User size={15} />
          </button>
        </div>
      </div>
    </aside>
  )
}

function ConversationItem({
  conv,
  isActive,
  isPinned,
  isRenaming,
  renameValue,
  renameInputRef,
  onSelect,
  onTogglePin,
  onDelete,
  onStartRename,
  onRenameChange,
  onCommitRename,
  onCancelRename,
}: {
  conv: Conversation
  isActive: boolean
  isPinned: boolean
  isRenaming: boolean
  renameValue: string
  renameInputRef: React.RefObject<HTMLInputElement>
  onSelect: () => void
  onTogglePin: (e: React.MouseEvent) => void
  onDelete: (e: React.MouseEvent) => void
  onStartRename: (e: React.MouseEvent) => void
  onRenameChange: (v: string) => void
  onCommitRename: () => void
  onCancelRename: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  if (isRenaming) {
    return (
      <div className="flex items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] px-2 py-1.5">
        <MessageSquare size={13} className="shrink-0 text-[var(--text-muted)]" />
        <input
          ref={renameInputRef}
          value={renameValue}
          onChange={(e) => onRenameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onCommitRename()
            if (e.key === 'Escape') onCancelRename()
          }}
          className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--text-primary)] outline-none"
        />
        <button
          type="button"
          onClick={onCommitRename}
          aria-label="Save title"
          className="rounded p-0.5 text-[var(--status-success)] hover:bg-[var(--bg-subtle)]"
        >
          <Check size={13} />
        </button>
        <button
          type="button"
          onClick={onCancelRename}
          aria-label="Cancel rename"
          className="rounded p-0.5 text-[var(--status-error)] hover:bg-[var(--bg-subtle)]"
        >
          <X size={13} />
        </button>
      </div>
    )
  }

  return (
    <div className="group relative flex items-center">
      <button
        type="button"
        onClick={onSelect}
        className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${isActive
          ? 'bg-[var(--sidebar-item-active)] font-semibold text-[var(--accent-text)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-primary)]'
          }`}
        title={conv.title}
      >
        {isPinned ? (
          <Pin size={12} className="shrink-0 text-[var(--accent-text)]" />
        ) : (
          <MessageSquare size={13} className="shrink-0 opacity-75" />
        )}
        <span className="truncate">{conv.title || 'New Chat'}</span>
      </button>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
          className={`mr-0.5 rounded-md p-1 text-[var(--text-muted)] transition-opacity hover:bg-[var(--sidebar-item-hover)] hover:text-[var(--text-primary)] ${menuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
            }`}
          aria-label="Conversation options"
        >
          <MoreHorizontal size={13} />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-1 text-[var(--text-primary)] shadow-[var(--shadow-lg)]">
            <button
              type="button"
              onClick={(e) => {
                setMenuOpen(false)
                onTogglePin(e)
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Pin size={12} />
              <span>{isPinned ? 'Unpin' : 'Pin chat'}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                setMenuOpen(false)
                onStartRename(e)
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Pencil size={12} />
              <span>Rename</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                setMenuOpen(false)
                onDelete(e)
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-[12px] text-[var(--status-error)] hover:bg-red-500/10"
            >
              <Trash2 size={12} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
