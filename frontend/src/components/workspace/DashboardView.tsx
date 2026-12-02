import { useEffect, useState } from 'react'
import {
  MessageSquare,
  FileText,
  AudioLines,
  Sparkles,
  Code2,
  Mic2,
  Plus,
  Cpu,
  StickyNote,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { api, type Conversation, type DocumentItem, type Note, type AIStatus } from '../../lib/api'

interface DashboardViewProps {
  dark?: boolean
  onNavigate: (viewId: string) => void
  onSelectConversation: (id: number) => void
  onCreateConversation: () => void
  aiStatus?: AIStatus | null
}

export default function DashboardView({
  onNavigate,
  onSelectConversation,
  onCreateConversation,
  aiStatus,
}: DashboardViewProps) {
  const { user } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    const fetchData = async () => {
      try {
        const [convRes, docRes, noteRes] = await Promise.allSettled([
          api.listConversations(),
          api.listDocuments(),
          api.listNotes(),
        ])

        if (isMounted) {
          if (convRes.status === 'fulfilled') setConversations(convRes.value.conversations)
          if (docRes.status === 'fulfilled') setDocuments(docRes.value.documents)
          if (noteRes.status === 'fulfilled') setNotes(noteRes.value.notes)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    fetchData()
    return () => {
      isMounted = false
    }
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = user?.name ? user.name.split(' ')[0] : 'there'
  const isOnline = aiStatus?.internet_connected ?? true
  const activeModel = aiStatus?.model || 'Auto Hybrid Router'
  const activeProvider = aiStatus?.active_provider ? aiStatus.active_provider.toUpperCase() : 'AUTO'

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-app)] px-5 py-7 sm:px-8 lg:px-10 space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7 md:flex-row md:items-center shadow-[var(--shadow-sm)]">
        <div className="space-y-2">
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
            {greeting}, {firstName}.
          </h1>
          <p className="max-w-2xl text-[14px] leading-relaxed text-[var(--text-secondary)]">
            Resume recent conversations, inspect your indexed RAG documents, or launch one of the workspace AI tools.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2.5 md:items-end">
          <button
            type="button"
            onClick={onCreateConversation}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors"
          >
            <Plus size={15} />
            <span>Start New Chat</span>
          </button>
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1 text-[12px] text-[var(--text-secondary)]">
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
              }`}
            />
            <span>
              {activeProvider}: {activeModel}
            </span>
          </div>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <MetricCard
          icon={MessageSquare}
          label="Conversations"
          value={loading ? '...' : String(conversations.length)}
          detail="Saved chat threads"
          onClick={() => onNavigate('chat')}
        />
        <MetricCard
          icon={FileText}
          label="Indexed Documents"
          value={loading ? '...' : String(documents.length)}
          detail="Document RAG archive"
          onClick={() => onNavigate('rag')}
        />
        <MetricCard
          icon={StickyNote}
          label="Saved Notes"
          value={loading ? '...' : String(notes.length)}
          detail="Markdown workspace notes"
          onClick={() => onNavigate('notes')}
        />
        <MetricCard
          icon={Cpu}
          label="Connectivity"
          value={isOnline ? 'Online' : 'Offline'}
          detail={isOnline ? 'Hybrid routing ready' : 'Local Ollama mode'}
          onClick={() => onNavigate('settings')}
        />
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">Quick Actions</h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Open frequently used workspace tools directly
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workshop')}
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-text)] hover:underline"
          >
            <span>All Tools</span>
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <ActionTile icon={MessageSquare} label="AI Chat" sub="Streaming chat" onClick={() => onNavigate('chat')} />
          <ActionTile icon={FileText} label="Documents & RAG" sub="PDF & DOCX Q&A" onClick={() => onNavigate('rag')} />
          <ActionTile icon={Code2} label="Code Assistant" sub="Debug & refactor" onClick={() => onNavigate('code')} />
          <ActionTile icon={Sparkles} label="Image Studio" sub="Generate visuals" onClick={() => onNavigate('image-gen')} />
          <ActionTile icon={AudioLines} label="Voice Assistant" sub="Speech loop" onClick={() => onNavigate('voice')} />
          <ActionTile icon={Mic2} label="Interview Coach" sub="Mock rubric prep" onClick={() => onNavigate('interview')} />
        </div>
      </div>

      {/* Recent Conversations & Documents */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <MessageSquare size={17} className="text-[var(--accent-text)]" />
                <div>
                  <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">Recent Conversations</h3>
                  <p className="text-[12px] text-[var(--text-secondary)]">Click a thread to resume</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCreateConversation}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-text)] hover:underline"
              >
                <Plus size={14} />
                <span>New</span>
              </button>
            </div>

            {loading ? (
              <p className="py-8 text-center text-[13px] text-[var(--text-secondary)]">Loading conversations...</p>
            ) : conversations.length === 0 ? (
              <div className="space-y-2 py-8 text-center">
                <p className="text-[13.5px] font-medium text-[var(--text-primary)]">No conversations yet</p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Start a new chat to use streaming AI, web search, and document context.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.slice(0, 5).map((conv) => (
                  <button
                    type="button"
                    key={conv.id}
                    onClick={() => onSelectConversation(conv.id)}
                    className="group flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                        {conv.title || 'Untitled Conversation'}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                        {new Date(conv.updated_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <ChevronRight size={15} className="shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {conversations.length > 5 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="mt-4 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              View all {conversations.length} conversations
            </button>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <FileText size={17} className="text-[var(--accent-text)]" />
                <div>
                  <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">RAG Knowledge Base</h3>
                  <p className="text-[12px] text-[var(--text-secondary)]">Indexed documents ready for Q&A</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('rag')}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-text)] hover:underline"
              >
                <Plus size={14} />
                <span>Upload</span>
              </button>
            </div>

            {loading ? (
              <p className="py-8 text-center text-[13px] text-[var(--text-secondary)]">Loading documents...</p>
            ) : documents.length === 0 ? (
              <div className="space-y-2 py-8 text-center">
                <p className="text-[13.5px] font-medium text-[var(--text-primary)]">No documents indexed</p>
                <p className="mx-auto max-w-xs text-[12.5px] text-[var(--text-secondary)]">
                  Upload PDFs, DOCX, or text files to ask grounded questions.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.slice(0, 5).map((doc) => (
                  <button
                    type="button"
                    key={doc.id}
                    onClick={() => onNavigate('rag')}
                    className="group flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="flex min-w-0 items-center gap-3 pr-3">
                      <span className="shrink-0 rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-[var(--accent-text)]">
                        {doc.file_type || 'PDF'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                          {doc.filename}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                          {Math.round(doc.filesize / 1024)} KB - {doc.chunk_count || 1} chunks
                        </p>
                      </div>
                    </div>
                    <ChevronRight size={15} className="shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('rag')}
            className="mt-4 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            Manage Documents
          </button>
        </div>
      </div>
    </div>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  onClick,
}: {
  icon: typeof MessageSquare
  label: string
  value: string
  detail: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-[var(--shadow-sm)] transition-colors hover:border-[var(--border-strong)]"
    >
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
        <Icon size={17} />
      </div>
      <p className="text-[24px] font-semibold tracking-tight text-[var(--text-primary)]">{value}</p>
      <p className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">{label}</p>
      <p className="mt-0.5 truncate text-[12px] text-[var(--text-secondary)]">{detail}</p>
    </button>
  )
}

function ActionTile({
  icon: Icon,
  label,
  sub,
  onClick,
}: {
  icon: typeof MessageSquare
  label: string
  sub: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-sm)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
    >
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
        <Icon size={17} />
      </div>
      <span className="text-[13px] font-semibold leading-snug text-[var(--text-primary)]">{label}</span>
      <span className="mt-0.5 w-full truncate text-[11.5px] text-[var(--text-secondary)]">{sub}</span>
    </button>
  )
}
