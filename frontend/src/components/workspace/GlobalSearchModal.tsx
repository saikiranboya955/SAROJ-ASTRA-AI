import { useState, useEffect, useRef } from 'react'
import { Search, MessageSquare, FileText, Brain, Loader2, X, StickyNote, Bookmark } from 'lucide-react'
import { api } from '../../lib/api'

export default function GlobalSearchModal({
  isOpen,
  onClose,
  onSelectResult,
}: {
  dark?: boolean
  isOpen: boolean
  onClose: () => void
  onSelectResult: (type: string, id: string | number) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Array<{ id: string; type: string; title: string; snippet: string; target_id: string | number }>>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      setQuery('')
      setResults([])
    }
  }, [isOpen])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }

    const timer = setTimeout(() => {
      setLoading(true)
      api
        .searchGlobal(query.trim())
        .then((res) =>
          setResults(
            res.results.map((r) => ({
              id: `${r.type}-${r.id}`,
              type: r.type,
              title: r.title,
              snippet: r.snippet,
              target_id: r.id,
            }))
          )
        )
        .catch(() => setResults([]))
        .finally(() => setLoading(false))
    }, 250)

    return () => clearTimeout(timer)
  }, [query])

  if (!isOpen) return null

  const getIcon = (type: string) => {
    switch (type) {
      case 'document':
        return <FileText size={16} className="text-[var(--accent-text)]" />
      case 'memory':
        return <Brain size={16} className="text-[var(--accent-text)]" />
      case 'note':
        return <StickyNote size={16} className="text-[var(--accent-text)]" />
      case 'prompt':
        return <Bookmark size={16} className="text-[var(--accent-text)]" />
      default:
        return <MessageSquare size={16} className="text-[var(--accent-text)]" />
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global workspace search"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-lg)]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search size={18} className="text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations, notes, documents, prompts, memories..."
            className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
          />
          {loading ? (
            <Loader2 size={16} className="animate-spin text-[var(--accent-text)]" />
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {query.trim() && results.length === 0 && !loading && (
            <p className="p-4 text-center text-[13px] text-[var(--text-secondary)]">
              No results found for &quot;{query}&quot;
            </p>
          )}

          {!query.trim() && (
            <p className="p-4 text-center text-[13px] text-[var(--text-secondary)]">
              Type a keyword to search across conversations, notes, files, prompts, and memories.
            </p>
          )}

          {results.map((r) => (
            <button
              type="button"
              key={r.id}
              onClick={() => {
                onSelectResult(r.type, r.target_id)
                onClose()
              }}
              className="flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="mt-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2">
                {getIcon(r.type)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">{r.title}</p>
                <p className="truncate text-[12px] text-[var(--text-secondary)]">{r.snippet}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
