import { useEffect, useRef, useState } from 'react'
import {
  FileText,
  Upload,
  Trash2,
  Brain,
  Plus,
  UserSearch,
  Mic2,
  Youtube,
  Loader2,
  CheckCircle2,
  Sparkles,
  Code2,
  Copy,
  Check,
  Image as ImageIcon,
  ScanText,
  BarChart3,
  StickyNote,
  Mail,
  Mic,
  Bookmark,
  History,
  Search,
  Send,
  ArrowRight,
  ArrowLeft,
  Star,
  Pencil,
  X,
  Eye,
  AlertCircle,
} from 'lucide-react'
import { api, ApiError, DocumentItem, NoteItem, PromptItem, Conversation } from '../../lib/api'
import MarkdownRenderer from '../MarkdownRenderer'

const TOOL_INPUT =
  'rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none focus:border-[var(--accent)]'
const TOOL_CARD =
  'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
const TOOL_PRIMARY_BTN =
  'rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold transition-colors disabled:opacity-50'
const TOOL_SECONDARY_BTN =
  'rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] font-medium transition-colors disabled:opacity-50'
const TOOL_ERROR =
  'rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-700 dark:text-red-300'
const TOOL_FILE_INPUT =
  'w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] p-2 text-[12.5px] text-[var(--text-secondary)] outline-none file:mr-3 file:rounded-md file:border file:border-[var(--accent-border)] file:bg-[var(--accent-soft)] file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-[var(--accent-text)]'

// ==========================================
// 1. RAG DOCUMENT INTELLIGENCE
// ==========================================

export function RAGDocumentView({ dark = true }: { dark?: boolean }) {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<{
    stage: string
    progress: number
    current_page?: number
    total_pages?: number
    message: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null)
  const [docQuestion, setDocQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [qaAnswer, setQaAnswer] = useState<string | null>(null)
  const [qaPages, setQaPages] = useState<number[]>([])
  const [summarizing, setSummarizing] = useState(false)
  const [summaryResult, setSummaryResult] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.listDocuments()
      setDocuments(res.documents)
      if (res.documents.length > 0 && !selectedDocId) {
        setSelectedDocId(res.documents[0].id)
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError(null)
    setUploadProgress({ stage: 'uploading', progress: 5, message: `Uploading ${file.name}...` })
    try {
      const newDoc = await api.uploadDocumentWithProgress(file, (evt) => {
        setUploadProgress(evt)
      })
      await load()
      setSelectedDocId(newDoc.id)
      setQaAnswer(null)
      setQaPages([])
      setSummaryResult(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to upload document')
      setUploadProgress(null)
    } finally {
      setUploading(false)
      setTimeout(() => setUploadProgress(null), 2200)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.deleteDocument(id)
      setDocuments((prev) => {
        const next = prev.filter((d) => d.id !== id)
        if (selectedDocId === id) {
          setSelectedDocId(next[0]?.id ?? null)
          setQaAnswer(null)
          setQaPages([])
          setSummaryResult(null)
        }
        return next
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete document')
    }
  }

  const handleAsk = async () => {
    if (!selectedDocId || !docQuestion.trim()) return
    setAsking(true)
    setError(null)
    setQaAnswer(null)
    setQaPages([])
    try {
      const res = await api.askDocument(selectedDocId, docQuestion.trim())
      setQaAnswer(res.answer)
      setQaPages(res.retrieved_pages || [])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to answer question about document')
    } finally {
      setAsking(false)
    }
  }

  const handleSummarize = async () => {
    if (!selectedDocId) return
    setSummarizing(true)
    setError(null)
    setSummaryResult(null)
    try {
      const res = await api.summarizeDocument(selectedDocId)
      setSummaryResult(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to summarize document')
    } finally {
      setSummarizing(false)
    }
  }

  const selectedDoc = documents.find((d) => d.id === selectedDocId)

  return (
    <div className="flex w-full flex-1 flex-col space-y-5 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
            <FileText size={20} className="text-[var(--accent-text)]" />
            <span>Documents &amp; RAG Intelligence</span>
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Upload complete PDFs, DOCX, TXT, MD, or CSV files for full-document page extraction, vector indexing, and cited Q&amp;A.
          </p>
        </div>
        <label className={`flex cursor-pointer items-center gap-2 px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}>
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          <span>{uploading ? 'Indexing...' : 'Upload Document'}</span>
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
            accept=".pdf,.docx,.txt,.md,.csv,.json"
          />
        </label>
      </div>

      {uploadProgress && (
        <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 space-y-2">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[var(--text-primary)]">
            <span className="flex items-center gap-2">
              {uploadProgress.stage === 'ready' ? (
                <CheckCircle2 size={15} className="text-[var(--status-success)]" />
              ) : (
                <Loader2 size={15} className="animate-spin text-[var(--accent-text)]" />
              )}
              <span>{uploadProgress.message}</span>
            </span>
            <span className="font-mono text-[12px] text-[var(--accent-text)]">{uploadProgress.progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(4, uploadProgress.progress))}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-[var(--accent-text)]" size={24} />
        </div>
      ) : documents.length === 0 ? (
        <div className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-12 text-center">
          <FileText size={34} className="mb-3 text-[var(--text-muted)]" />
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">No documents uploaded yet</p>
          <p className="mt-1 max-w-md text-[12.5px] text-[var(--text-secondary)]">
            Upload multi-page PDFs, technical specs, or research papers to index every page with citation-backed retrieval.
          </p>
        </div>
      ) : (
        <div className="w-full space-y-5">
          {/* Full-width Indexed Documents Bar (eliminates empty left-column vertical void) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Indexed Documents ({documents.length})
              </p>
              <span className="text-[11.5px] text-[var(--text-muted)]">
                Select a document to inspect full-PDF retrieval &amp; summaries
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {documents.map((doc) => {
                const isSel = doc.id === selectedDocId
                const pageCnt = doc.page_count || 1
                return (
                  <div
                    key={doc.id}
                    onClick={() => {
                      setSelectedDocId(doc.id)
                      setQaAnswer(null)
                      setQaPages([])
                      setSummaryResult(null)
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                      isSel
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`shrink-0 rounded-lg p-2 ${
                          isSel
                            ? 'bg-[var(--accent)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--accent-text)]'
                        }`}
                      >
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">{doc.filename}</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {pageCnt} {pageCnt === 1 ? 'page' : 'pages'} - {doc.chunk_count || 1} chunks - {(doc.filesize / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(doc.id)
                      }}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--status-error)] transition-colors"
                      title="Delete document"
                      aria-label={`Delete ${doc.filename}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Full-width Primary Document Analysis & Q&A Workspace */}
          <div className="w-full space-y-4">
            {selectedDoc ? (
              <div className={`space-y-5 p-5 sm:p-6 ${TOOL_CARD}`}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <div className="min-w-0 space-y-1">
                    <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[var(--text-primary)]">
                      <FileText size={17} className="shrink-0 text-[var(--accent-text)]" />
                      <span className="truncate">{selectedDoc.filename}</span>
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-secondary)]">
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-primary)]">
                        {selectedDoc.page_count || 1} {(selectedDoc.page_count || 1) === 1 ? 'page' : 'pages'}
                      </span>
                      <span>{selectedDoc.chunk_count || 1} chunks</span>
                      <span>{(selectedDoc.filesize / 1024).toFixed(1)} KB</span>
                      <span>{(selectedDoc.char_count || selectedDoc.filesize).toLocaleString()} chars</span>
                      {selectedDoc.embedding_model && (
                        <span className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[10.5px]">
                          {selectedDoc.embedding_model}
                        </span>
                      )}
                      <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent-text)]">
                        {selectedDoc.extraction_status || 'completed'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSummarize}
                    disabled={summarizing}
                    className={`flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] ${TOOL_SECONDARY_BTN}`}
                  >
                    {summarizing ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} className="text-[var(--accent-text)]" />}
                    <span>{summarizing ? 'Summarizing...' : 'Executive Summary'}</span>
                  </button>
                </div>

                {selectedDoc.processing_error && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[12.5px] text-amber-700 dark:text-amber-300">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{selectedDoc.processing_error}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <label htmlFor="rag-doc-question" className="block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Ask a question across the full document
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="rag-doc-question"
                      type="text"
                      value={docQuestion}
                      onChange={(e) => setDocQuestion(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
                      placeholder="Ask about any section, e.g. What is discussed on the final pages or page 18?"
                      className={`flex-1 px-3.5 py-2.5 text-[13.5px] ${TOOL_INPUT}`}
                    />
                    <button
                      type="button"
                      onClick={handleAsk}
                      disabled={asking || !docQuestion.trim()}
                      className={`flex items-center justify-center gap-1.5 px-5 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
                    >
                      {asking ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                      <span>Ask</span>
                    </button>
                  </div>
                </div>

                {qaAnswer && (
                  <div className="space-y-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                        Grounded Document Answer
                      </span>
                      {qaPages.length > 0 && (
                        <span className="text-[11.5px] font-mono text-[var(--text-secondary)]">
                          Pages consulted: {qaPages.join(', ')}
                        </span>
                      )}
                    </div>
                    <div className="text-[13.5px] leading-relaxed">
                      <MarkdownRenderer content={qaAnswer} dark={dark} />
                    </div>
                  </div>
                )}

                {summaryResult && (
                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                      Executive Summary
                    </span>
                    <div className="max-h-[460px] overflow-y-auto text-[13.5px] leading-relaxed">
                      <MarkdownRenderer content={summaryResult} dark={dark} />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-12 text-center">
                <FileText size={30} className="mb-2 text-[var(--text-muted)]" />
                <p className="text-[13.5px] font-medium text-[var(--text-secondary)]">
                  Select a document to ask questions or generate an executive summary.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ==========================================
// 2. MEMORY SERVICE VIEW
// ==========================================

export function MemoryView({ dark: _dark = true }: { dark?: boolean }) {
  const [memories, setMemories] = useState<Array<{ id: number; key: string; value: string; created_at: string }>>([])
  const [loading, setLoading] = useState(true)
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.listMemories()
      setMemories(res.memories)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load memories')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!key.trim() || !value.trim()) return
    setSaving(true)
    setError(null)
    try {
      await api.createMemory(key.trim(), value.trim())
      setKey('')
      setValue('')
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save memory')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.deleteMemory(id)
      setMemories((prev) => prev.filter((m) => m.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete memory')
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <Brain size={20} className="text-[var(--accent-text)]" />
          <span>Long-Term AI Memory</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Manage persistent facts and preferences that SarojAstra AI recalls across conversations.
        </p>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className={`space-y-3 p-5 ${TOOL_CARD}`}>
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Add New Fact or Preference
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="text"
            placeholder="Key (e.g. Preferred Language, Role)"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className={`px-3 py-2 text-[13px] ${TOOL_INPUT}`}
          />
          <input
            type="text"
            placeholder="Value (e.g. TypeScript & FastAPI, Staff Engineer)"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={`px-3 py-2 text-[13px] md:col-span-2 ${TOOL_INPUT}`}
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !key.trim() || !value.trim()}
            className={`flex items-center gap-2 px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
          >
            <Plus size={15} />
            <span>{saving ? 'Saving...' : 'Remember Fact'}</span>
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-[var(--accent-text)]" size={24} />
        </div>
      ) : memories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-12 text-center">
          <Brain size={34} className="mb-3 text-[var(--text-muted)]" />
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">No custom memories saved yet</p>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Add facts above to personalize answers across future sessions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {memories.map((mem) => (
            <div key={mem.id} className={`flex items-start justify-between p-4 ${TOOL_CARD}`}>
              <div className="min-w-0 pr-3">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                  {mem.key}
                </p>
                <p className="mt-1 text-[13.5px] font-medium leading-snug text-[var(--text-primary)]">{mem.value}</p>
                <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                  {new Date(mem.created_at).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(mem.id)}
                aria-label={`Delete memory ${mem.key}`}
                className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--status-error)] transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==========================================
// 3. RESUME ANALYZER VIEW
// ==========================================

export function ResumeAnalyzerView({ dark = true }: { dark?: boolean }) {
  const [role, setRole] = useState('Senior Software Engineer')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async () => {
    if (!text.trim() && !file) return
    setLoading(true)
    setError(null)
    try {
      const res = file ? await api.uploadResumeFile(file, role) : await api.analyzeResume(text, role)
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <UserSearch size={20} className="text-[var(--accent-text)]" />
          <span>ATS Resume Analyzer</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Upload a PDF/DOCX/TXT resume or paste text for ATS compatibility scoring, skill extraction, and recommendations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="space-y-4 md:col-span-1">
          <div>
            <label htmlFor="resume-role" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Target Role
            </label>
            <input
              id="resume-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Backend Architect, AI Engineer"
              className={`w-full px-3.5 py-2 text-[13px] ${TOOL_INPUT}`}
            />
          </div>

          <div>
            <label htmlFor="resume-file" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Upload Resume (PDF / DOCX / TXT)
            </label>
            <input
              id="resume-file"
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className={TOOL_FILE_INPUT}
            />
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || (!text.trim() && !file)}
            className={`flex w-full items-center justify-center gap-2 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Run ATS Evaluation'}
          </button>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="resume-text" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Or Paste Resume Text
          </label>
          <textarea
            id="resume-text"
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste resume text, bullet points, skills, and experience..."
            className={`w-full resize-none p-3.5 font-mono text-[13px] ${TOOL_INPUT}`}
          />
        </div>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {result && (
        <div className={`space-y-6 p-6 ${TOOL_CARD}`}>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                Evaluation Result
              </span>
              <h3 className="text-[18px] font-semibold text-[var(--text-primary)]">{role}</h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-[11px] font-semibold uppercase text-[var(--text-secondary)]">ATS Match Score</span>
                <p className="text-[24px] font-bold leading-none text-[var(--accent-text)]">{result.score}%</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                <Sparkles size={18} />
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Detected Technical Skills
            </h4>
            <div className="flex flex-wrap gap-2">
              {result.skills?.map((skill: string, i: number) => (
                <span
                  key={i}
                  className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-[12px] font-medium text-[var(--accent-text)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {result.full_report_markdown && (
            <div className="border-t border-[var(--border-subtle)] pt-4">
              <MarkdownRenderer content={result.full_report_markdown} dark={dark} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ==========================================
// 4. INTERVIEW COACH VIEW
// ==========================================

const INTERVIEW_ROLES = [
  'Machine Learning Engineer',
  'Data Scientist',
  'AI Engineer',
  'Generative AI Engineer',
  'Full Stack Engineer',
  'Software Engineer',
  'Python Developer',
  'Data Engineer',
  'System Design & Cloud Architect',
]

export function InterviewCoachView({ dark = true }: { dark?: boolean }) {
  const [role, setRole] = useState('Machine Learning Engineer')
  const [type, setType] = useState('Technical Architecture & ML')
  const [loading, setLoading] = useState(false)
  const [questions, setQuestions] = useState<string[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [feedback, setFeedback] = useState<any>(null)
  const [showingAnswer, setShowingAnswer] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)

  const generateQuestions = async () => {
    setLoading(true)
    setError(null)
    setFeedback(null)
    setShowingAnswer(false)
    setCurrentIdx(0)
    setCompleted(false)
    try {
      const res = await api.interviewCoach(role, type)
      setQuestions(res.questions)
      setUserAnswer('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate interview questions')
    } finally {
      setLoading(false)
    }
  }

  const submitAnswer = async () => {
    const q = questions[currentIdx]
    if (!q || !userAnswer.trim()) return
    setLoading(true)
    setError(null)
    setShowingAnswer(false)
    try {
      const res = await api.interviewCoach(role, type, userAnswer, q, 'evaluate')
      setFeedback(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to evaluate answer')
    } finally {
      setLoading(false)
    }
  }

  const handleShowAnswer = async () => {
    const q = questions[currentIdx]
    if (!q) return
    setLoading(true)
    setError(null)
    setShowingAnswer(true)
    setFeedback(null)
    try {
      const res = await api.interviewCoach(role, type, undefined, q, 'model_answer')
      setFeedback({
        feedback: res.feedback,
        score: null,
        suggested_improvements: null,
        isModelAnswer: true,
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to retrieve model answer')
    } finally {
      setLoading(false)
    }
  }

  const handleNextQuestion = () => {
    setFeedback(null)
    setShowingAnswer(false)
    setUserAnswer('')
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1)
    } else {
      setCompleted(true)
    }
  }

  const activeQuestion = questions[currentIdx]

  return (
    <div className="flex w-full flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="w-full space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-4">
          <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
            <Mic2 size={20} className="text-[var(--accent-text)]" />
            <span>AI Mock Interview Coach</span>
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Practice role-specific interviews one question at a time with rubric grading and model reference answers.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="interview-role" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Target Role
            </label>
            <select
              id="interview-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={`w-full px-3.5 py-2.5 text-[13px] ${TOOL_INPUT}`}
            >
              {INTERVIEW_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-64">
            <label htmlFor="interview-track" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Interview Track
            </label>
            <select
              id="interview-track"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={`w-full px-3.5 py-2.5 text-[13px] ${TOOL_INPUT}`}
            >
              <option>Technical Architecture &amp; ML</option>
              <option>Algorithms &amp; Data Structures</option>
              <option>System Design &amp; Scalability</option>
              <option>Behavioral &amp; Engineering Leadership</option>
            </select>
          </div>

          <button
            type="button"
            onClick={generateQuestions}
            disabled={loading}
            className={`flex items-center gap-2 px-5 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
          >
            {loading && questions.length === 0 ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              'Start Interview Session'
            )}
          </button>
        </div>

        {error && (
          <div role="alert" className={TOOL_ERROR}>
            {error}
          </div>
        )}

        {questions.length > 0 && !completed && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--accent-text)]">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-[12.5px] text-[var(--text-secondary)]">
                  {role} - {type}
                </span>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className={`px-3 py-1 text-[12px] ${TOOL_SECONDARY_BTN}`}
              >
                Skip Question
              </button>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
              />
            </div>

            <div className={`space-y-5 p-6 ${TOOL_CARD}`}>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                  Interview Prompt
                </span>
                <h3 className="mt-2 text-[17px] font-semibold leading-snug text-[var(--text-primary)] sm:text-[19px]">
                  {activeQuestion}
                </h3>
              </div>

              <div className="space-y-2">
                <label htmlFor="interview-answer" className="block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Your Answer
                </label>
                <textarea
                  id="interview-answer"
                  rows={6}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder="Structure your answer clearly: state core principles, architecture trade-offs, and edge cases..."
                  className={`w-full p-4 text-[13.5px] leading-relaxed ${TOOL_INPUT}`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={submitAnswer}
                    disabled={loading || !userAnswer.trim()}
                    className={`flex items-center gap-2 px-5 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
                  >
                    {loading && !showingAnswer ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      'Submit Answer'
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleShowAnswer}
                    disabled={loading}
                    className={`px-4 py-2 text-[13px] ${TOOL_SECONDARY_BTN}`}
                  >
                    {loading && showingAnswer ? <Loader2 size={15} className="animate-spin" /> : 'Show Model Answer'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="text-[12.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Skip to Next -&gt;
                </button>
              </div>

              {feedback && (
                <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-[11.5px] font-semibold uppercase text-[var(--accent-text)]">
                        {feedback.isModelAnswer || showingAnswer
                          ? 'Model Reference Answer'
                          : (feedback.score ?? 0) >= 8
                            ? 'Strong Answer'
                            : (feedback.score ?? 0) >= 5
                              ? 'Partially Correct'
                              : 'Needs Improvement'}
                      </span>
                      {!feedback.isModelAnswer && !showingAnswer && typeof feedback.score === 'number' && (
                        <span className="text-[14px] font-bold text-[var(--text-primary)]">
                          Score: {feedback.score} / 10
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className={`flex items-center gap-1.5 px-4 py-1.5 text-[12.5px] ${TOOL_PRIMARY_BTN}`}
                    >
                      <span>Next Question</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>

                  <div className="space-y-3 text-[13.5px] leading-relaxed">
                    <MarkdownRenderer content={feedback.feedback || ''} dark={dark} />

                    {!feedback.isModelAnswer &&
                      !showingAnswer &&
                      feedback.suggested_improvements &&
                      feedback.suggested_improvements.length > 0 && (
                        <div className="border-t border-[var(--border-subtle)] pt-3">
                          <h4 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                            Key Recommendations
                          </h4>
                          <ul className="list-disc space-y-1 pl-5 text-[var(--text-secondary)]">
                            {feedback.suggested_improvements.map((imp: string, i: number) => (
                              <li key={i}>{imp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {completed && (
          <div className={`space-y-4 p-10 text-center ${TOOL_CARD}`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--status-success)]">
              <CheckCircle2 size={28} />
            </div>
            <h3 className="text-[20px] font-semibold text-[var(--text-primary)]">Interview Session Completed</h3>
            <p className="mx-auto max-w-md text-[13.5px] text-[var(--text-secondary)]">
              You completed all {questions.length} mock interview questions for{' '}
              <span className="font-semibold text-[var(--text-primary)]">{role}</span>.
            </p>
            <button
              type="button"
              onClick={generateQuestions}
              className={`px-6 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
            >
              Start Another Session
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ==========================================
// 5. YOUTUBE SUMMARIZER VIEW
// ==========================================

export function YouTubeSummarizerView({ dark = true }: { dark?: boolean }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSummarize = async () => {
    if (!url.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.summarizeYoutube(url.trim())
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid YouTube URL format')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <Youtube size={20} className="text-[var(--accent-text)]" />
          <span>YouTube Video Summarizer</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Paste a YouTube video URL to extract captions and generate structured highlights and takeaways.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className={`flex-1 px-4 py-2.5 text-[13px] ${TOOL_INPUT}`}
        />
        <button
          type="button"
          onClick={handleSummarize}
          disabled={loading || !url.trim()}
          className={`flex items-center justify-center gap-2 px-5 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Summarize Video'}
        </button>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {result && (
        <div className={`space-y-4 p-6 ${TOOL_CARD}`}>
          <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">{result.video_title}</h3>

          <div>
            <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
              Key Takeaways
            </h4>
            <div className="flex flex-wrap gap-2">
              {result.key_takeaways?.map((kt: string, i: number) => (
                <span
                  key={i}
                  className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)]"
                >
                  {kt}
                </span>
              ))}
            </div>
          </div>

          {result.detailed_markdown && (
            <div className="border-t border-[var(--border-subtle)] pt-4">
              <MarkdownRenderer content={result.detailed_markdown} dark={dark} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ==========================================
// 6. CODE ASSISTANT VIEW
// ==========================================

export function CodeAssistantView({ dark = true }: { dark?: boolean }) {
  const [code, setCode] = useState(
    'def is_palindrome(s):\n    # Clean input\n    cleaned = "".join(c.lower() for c in s if c.isalnum())\n    return cleaned == cleaned[::-1]'
  )
  const [action, setAction] = useState('explain')
  const [language, setLanguage] = useState('python')
  const [userPrompt, setUserPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleExecute = async () => {
    if (!code.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.codeAssistant({
        code: code.trim(),
        action,
        language,
        prompt_query: userPrompt.trim() || undefined,
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Code Assistant failed')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyCode = () => {
    const textToCopy = result?.result_code || result?.full_markdown || ''
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <Code2 size={20} className="text-[var(--accent-text)]" />
          <span>Code Assistant</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Explain, refactor, debug, or generate unit tests across Python, TypeScript, Go, Rust, SQL, and more.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'explain', label: 'Explain Logic' },
          { id: 'refactor', label: 'Refactor' },
          { id: 'debug', label: 'Find Bugs' },
          { id: 'senior_debug', label: 'Python AST Audit' },
          { id: 'unit_tests', label: 'Unit Tests' },
          { id: 'generate', label: 'Generate Code' },
        ].map((act) => (
          <button
            type="button"
            key={act.id}
            onClick={() => setAction(act.id)}
            className={`rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
              action === act.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {act.label}
          </button>
        ))}

        <div className="ml-auto">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Programming language"
            className={`px-3 py-1.5 text-[12.5px] ${TOOL_INPUT}`}
          >
            <option value="python">Python</option>
            <option value="typescript">TypeScript</option>
            <option value="javascript">JavaScript</option>
            <option value="sql">SQL</option>
            <option value="go">Go</option>
            <option value="rust">Rust</option>
            <option value="java">Java</option>
            <option value="cpp">C++</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <label htmlFor="code-input" className="block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Source Code
          </label>
          <textarea
            id="code-input"
            rows={12}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste or write code here..."
            className={`w-full resize-none p-3.5 font-mono text-[13px] ${TOOL_INPUT}`}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Optional note (e.g. 'Optimize for O(n)')"
              className={`flex-1 px-3 py-2 text-[12.5px] ${TOOL_INPUT}`}
            />
            <button
              type="button"
              onClick={handleExecute}
              disabled={loading || !code.trim()}
              className={`flex items-center justify-center gap-2 px-5 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : 'Run Assistant'}
            </button>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Analysis &amp; Output
            </span>
            {result && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1 text-[12px] font-medium text-[var(--accent-text)] hover:underline"
              >
                {copied ? <Check size={14} className="text-[var(--status-success)]" /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
            )}
          </div>

          <div className={`max-h-[480px] min-h-[300px] overflow-y-auto p-4 ${TOOL_CARD}`}>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="animate-spin text-[var(--accent-text)]" size={24} />
              </div>
            ) : result ? (
              <MarkdownRenderer content={result.full_markdown} dark={dark} />
            ) : (
              <p className="py-20 text-center text-[13px] text-[var(--text-secondary)]">
                Select an action and click &quot;Run Assistant&quot; to inspect your code.
              </p>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}
    </div>
  )
}

// ==========================================
// 7. IMAGE ANALYZER VIEW
// ==========================================

export function ImageAnalyzerView({ dark = true }: { dark?: boolean }) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [query, setQuery] = useState('Analyze this image and explain the key elements and visual hierarchy.')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) {
      setFile(selected)
      setPreviewUrl(URL.createObjectURL(selected))
      setResult(null)
      setError(null)
    }
  }

  const handleAnalyze = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.analyzeImage(file, query)
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Image analysis failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <ImageIcon size={20} className="text-[var(--accent-text)]" />
          <span>Image Analyzer</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Upload UI screenshots, diagrams, charts, or photos for structured visual inspection.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="img-analyzer-file" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Upload Image File
            </label>
            <input
              id="img-analyzer-file"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              className={TOOL_FILE_INPUT}
            />
          </div>

          {previewUrl && (
            <div className="flex max-h-[320px] items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <img src={previewUrl} alt="Preview" className="max-h-[290px] rounded-lg object-contain" />
            </div>
          )}

          <div>
            <label htmlFor="img-analyzer-query" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Inspection Prompt
            </label>
            <input
              id="img-analyzer-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`w-full px-3.5 py-2 text-[13px] ${TOOL_INPUT}`}
            />
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !file}
            className={`flex w-full items-center justify-center gap-2 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Inspect Image'}
          </button>
        </div>

        <div>
          <span className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Visual Inspection Report
          </span>
          <div className={`max-h-[500px] min-h-[360px] overflow-y-auto p-5 ${TOOL_CARD}`}>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="animate-spin text-[var(--accent-text)]" size={24} />
              </div>
            ) : result ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                    {result.filename}
                  </span>
                  <span className="flex items-center gap-1 text-[12px] font-semibold text-[var(--status-success)]">
                    <CheckCircle2 size={14} /> Processed
                  </span>
                </div>
                <MarkdownRenderer content={result.detailed_report_markdown} dark={dark} />
              </div>
            ) : (
              <p className="py-24 text-center text-[13px] text-[var(--text-secondary)]">
                Upload an image and run analysis to inspect visual elements.
              </p>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}
    </div>
  )
}

// ==========================================
// 8. OCR (OPTICAL CHARACTER RECOGNITION)
// ==========================================

export function OCRView({ dark: _dark = true }: { dark?: boolean }) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) {
      setFile(selected)
      setResult(null)
      setError(null)
    }
  }

  const handleExtract = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.performOcr(file)
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'OCR extraction failed')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (result?.extracted_text) {
      navigator.clipboard.writeText(result.extracted_text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <ScanText size={20} className="text-[var(--accent-text)]" />
          <span>OCR Text Extraction</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Upload PDFs or images (PNG, JPG, WEBP) to extract raw text, page count, and character statistics.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          onChange={handleFileChange}
          className={`flex-1 ${TOOL_FILE_INPUT}`}
        />
        <button
          type="button"
          onClick={handleExtract}
          disabled={loading || !file}
          className={`flex items-center gap-2 px-5 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Extract Text'}
        </button>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {result && (
        <div className={`space-y-4 p-5 ${TOOL_CARD}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">{result.filename}</span>
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-0.5 text-[12px] text-[var(--text-secondary)]">
                {result.page_count} {result.page_count === 1 ? 'Page' : 'Pages'} - {result.char_count} Characters
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] ${TOOL_SECONDARY_BTN}`}
            >
              {copied ? <Check size={14} className="text-[var(--status-success)]" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Extracted Text'}</span>
            </button>
          </div>

          <textarea
            readOnly
            rows={14}
            value={result.extracted_text}
            className={`w-full resize-none p-4 font-mono text-[13px] leading-relaxed ${TOOL_INPUT}`}
          />
        </div>
      )}
    </div>
  )
}

// ==========================================
// 9. DATA ANALYZER VIEW
// ==========================================

export function DataAnalyzerView({ dark = true }: { dark?: boolean }) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [rawText, setRawText] = useState('')

  const [previewSearch, setPreviewSearch] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  const [showCleanModal, setShowCleanModal] = useState(false)
  const [cleaning, setCleaning] = useState(false)
  const [cleanLog, setCleanLog] = useState<string[] | null>(null)
  const [cleanedCsv, setCleanedCsv] = useState<string | null>(null)
  const [cleanedJson, setCleanedJson] = useState<string | null>(null)
  const [removeDupes, setRemoveDupes] = useState(true)
  const [missingStrategy, setMissingStrategy] = useState('impute_median')
  const [outlierStrategy, setOutlierStrategy] = useState('clip_iqr')
  const [normalizeWs, setNormalizeWs] = useState(true)

  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) {
      setFile(selected)
      setResult(null)
      setError(null)
      setQaHistory([])
      setCleanLog(null)
      setCleanedCsv(null)
      setCleanedJson(null)
      setCurrentPage(1)
      const reader = new FileReader()
      reader.onload = (ev) => {
        setRawText((ev.target?.result as string) || '')
      }
      reader.readAsText(selected)
    }
  }

  const handleAnalyze = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.analyzeDataset(file)
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Dataset analysis failed')
    } finally {
      setLoading(false)
    }
  }

  const handleExecuteClean = async () => {
    if (!rawText) return
    setCleaning(true)
    setError(null)
    try {
      const res = await api.cleanDataset({
        dataset_content: rawText,
        filename: file?.name || 'dataset.csv',
        remove_duplicates: removeDupes,
        missing_strategy: missingStrategy,
        outlier_strategy: outlierStrategy,
        normalize_whitespace: normalizeWs,
      })
      setCleanLog(res.log)
      setCleanedCsv(res.cleaned_csv)
      setCleanedJson(res.cleaned_json)
      setRawText(res.cleaned_csv)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Dataset cleaning failed')
    } finally {
      setCleaning(false)
    }
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim() || !rawText) return
    setAsking(true)
    try {
      const res = await api.askDataset({
        dataset_content: rawText,
        filename: file?.name || 'dataset.csv',
        question: question.trim(),
      })
      setQaHistory((prev) => [...prev, { q: question.trim(), a: res.answer }])
      setQuestion('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to ask question')
    } finally {
      setAsking(false)
    }
  }

  const allRows: string[][] = result?.sample_rows || []
  const filteredRows = allRows.filter((r) =>
    previewSearch ? r.some((c) => c.toLowerCase().includes(previewSearch.toLowerCase())) : true
  )
  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1
  const paginatedRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
            <BarChart3 size={20} className="text-[var(--accent-text)]" />
            <span>Data Analyzer &amp; Cleaning Studio</span>
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Inspect schemas, compute deterministic statistics &amp; IQR outliers, filter rows, clean data, and export CSV/JSON.
          </p>
        </div>

        {result && (
          <button
            type="button"
            onClick={() => setShowCleanModal(true)}
            className={`flex items-center gap-2 px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
          >
            <Sparkles size={15} />
            <span>Clean &amp; Export Dataset</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          accept=".csv,.json,.tsv,.xlsx,.txt"
          onChange={handleFileChange}
          className={`flex-1 ${TOOL_FILE_INPUT}`}
        />
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading || !file}
          className={`flex items-center gap-2 px-5 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Compute Metrics'}
        </button>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <div className={`p-4 ${TOOL_CARD}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Total Records
              </span>
              <p className="mt-1 text-[20px] font-bold text-[var(--accent-text)]">{result.row_count.toLocaleString()}</p>
              <span className="text-[11px] text-[var(--text-muted)]">
                {result.file_type || 'CSV'} - {result.filesize_formatted || '0 B'}
              </span>
            </div>
            <div className={`p-4 ${TOOL_CARD}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Columns
              </span>
              <p className="mt-1 text-[20px] font-bold text-[var(--text-primary)]">{result.column_count}</p>
              <span className="text-[11px] text-[var(--text-muted)]">Features</span>
            </div>
            <div className={`p-4 ${TOOL_CARD}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Duplicates
              </span>
              <p className="mt-1 text-[20px] font-bold text-[var(--status-warning)]">{result.duplicate_rows}</p>
              <span className="text-[11px] text-[var(--text-muted)]">{result.duplicate_pct || 0}% of rows</span>
            </div>
            <div className={`p-4 ${TOOL_CARD}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Completeness
              </span>
              <p className="mt-1 text-[20px] font-bold text-[var(--status-success)]">{result.completeness_pct || 100}%</p>
              <span className="text-[11px] text-[var(--text-muted)]">Non-null rate</span>
            </div>
            <div className={`p-4 ${TOOL_CARD}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Quality
              </span>
              <p className="mt-2 text-[14px] font-bold text-[var(--text-primary)]">
                {result.data_quality_issues?.length === 0 ? 'Verified Clean' : `${result.data_quality_issues?.length} Notice(s)`}
              </p>
            </div>
          </div>

          {result.natural_language_insights && result.natural_language_insights.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--accent-text)]">
                <Sparkles size={15} />
                <span>Automated Computational Insights</span>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                {result.natural_language_insights.map((ins: string, i: number) => (
                  <li key={i}>{ins}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Interactive Data Preview Table */}
          <div className={`space-y-4 p-5 ${TOOL_CARD}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Interactive Dataset Preview</h3>
                <p className="text-[11.5px] text-[var(--text-secondary)]">
                  Showing {filteredRows.length} loaded records - Page {currentPage} of {totalPages}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Filter rows..."
                  value={previewSearch}
                  onChange={(e) => {
                    setPreviewSearch(e.target.value)
                    setCurrentPage(1)
                  }}
                  className={`px-3 py-1.5 text-[12px] ${TOOL_INPUT}`}
                />
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value))
                    setCurrentPage(1)
                  }}
                  aria-label="Rows per page"
                  className={`px-2.5 py-1.5 text-[12px] ${TOOL_INPUT}`}
                >
                  <option value={10}>10 / page</option>
                  <option value={25}>25 / page</option>
                  <option value={50}>50 / page</option>
                  <option value={100}>100 / page</option>
                </select>
              </div>
            </div>

            <div className="max-h-96 overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)]">
                  <tr className="border-b border-[var(--border-strong)]">
                    <th className="w-12 px-3 py-2.5 text-center font-semibold text-[var(--text-secondary)]">#</th>
                    {result.headers?.map((h: string, i: number) => {
                      const colType = result.columns_analysis?.[h]?.type || 'str'
                      return (
                        <th key={i} className="whitespace-nowrap px-3 py-2.5 font-semibold text-[var(--text-primary)]">
                          <div className="flex items-center gap-1.5">
                            <span>{h}</span>
                            <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-[var(--accent-text)]">
                              {colType}
                            </span>
                          </div>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  {paginatedRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                      <td className="px-3 py-2 text-center font-mono text-[11px] text-[var(--text-muted)]">
                        {(currentPage - 1) * pageSize + rIdx + 1}
                      </td>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="max-w-xs truncate whitespace-nowrap px-3 py-2 text-[var(--text-primary)]">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[12px] text-[var(--text-secondary)]">
                Page {currentPage} of {totalPages} ({filteredRows.length} total rows)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className={`px-2.5 py-1 text-[11.5px] ${TOOL_SECONDARY_BTN}`}
                >
                  First
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className={`px-2.5 py-1 text-[11.5px] ${TOOL_SECONDARY_BTN}`}
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className={`px-2.5 py-1 text-[11.5px] ${TOOL_SECONDARY_BTN}`}
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className={`px-2.5 py-1 text-[11.5px] ${TOOL_SECONDARY_BTN}`}
                >
                  Last
                </button>
              </div>
            </div>
          </div>

          <div className={`space-y-4 p-6 ${TOOL_CARD}`}>
            <MarkdownRenderer content={result.structured_report} dark={dark} />
          </div>

          <div className={`space-y-4 p-6 ${TOOL_CARD}`}>
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--text-primary)]">
              <Sparkles size={17} className="text-[var(--accent-text)]" />
              <span>Ask a Question About This Dataset</span>
            </h3>
            <form onSubmit={handleAsk} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. What is the mean salary? Are there outliers in age?"
                className={`flex-1 px-4 py-2.5 text-[13px] ${TOOL_INPUT}`}
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
              >
                {asking ? <Loader2 size={15} className="animate-spin" /> : 'Ask AI'}
              </button>
            </form>

            {qaHistory.length > 0 && (
              <div className="space-y-3 pt-2">
                {qaHistory.map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4">
                    <p className="text-[13px] font-semibold text-[var(--accent-text)]">Q: {item.q}</p>
                    <div className="mt-2 text-[13px] leading-relaxed">
                      <MarkdownRenderer content={item.a} dark={dark} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showCleanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl space-y-5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-[var(--shadow-lg)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="flex items-center gap-2 text-[16px] font-semibold">
                <Sparkles size={18} className="text-[var(--accent-text)]" />
                <span>Data Cleaning &amp; Export Engine</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCleanModal(false)}
                className="rounded-lg px-2 py-1 text-[13px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 text-[13px]">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">Remove Duplicate Rows</p>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">Deduplicate identical records automatically</p>
                </div>
                <input
                  type="checkbox"
                  checked={removeDupes}
                  onChange={(e) => setRemoveDupes(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              <div>
                <label className="mb-1 block text-[12px] font-semibold uppercase text-[var(--text-secondary)]">
                  Missing Values Strategy
                </label>
                <select
                  value={missingStrategy}
                  onChange={(e) => setMissingStrategy(e.target.value)}
                  className={`w-full p-2.5 text-[13px] ${TOOL_INPUT}`}
                >
                  <option value="impute_median">Impute with Column Median / Mode</option>
                  <option value="impute_mean">Impute with Column Mean (Numeric)</option>
                  <option value="drop_rows">Drop All Rows with Nulls</option>
                  <option value="keep">Keep Missing Values As-Is</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-semibold uppercase text-[var(--text-secondary)]">
                  Statistical Outlier Treatment (1.5x IQR)
                </label>
                <select
                  value={outlierStrategy}
                  onChange={(e) => setOutlierStrategy(e.target.value)}
                  className={`w-full p-2.5 text-[13px] ${TOOL_INPUT}`}
                >
                  <option value="clip_iqr">Clip Outliers to IQR Upper/Lower Bounds</option>
                  <option value="drop_rows">Drop Rows Containing Outliers</option>
                  <option value="keep">Retain Outliers Untouched</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">Normalize Whitespace &amp; Encodings</p>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">Trim spaces and strip invalid characters</p>
                </div>
                <input
                  type="checkbox"
                  checked={normalizeWs}
                  onChange={(e) => setNormalizeWs(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              {cleanLog && (
                <div className="space-y-2 rounded-lg border border-emerald-600/30 bg-emerald-500/10 p-4">
                  <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--status-success)]">
                    Transformations Executed
                  </span>
                  <ul className="list-disc space-y-1 pl-5 text-[12px] text-[var(--text-primary)]">
                    {cleanLog.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex gap-2">
                {cleanedCsv && (
                  <button
                    type="button"
                    onClick={() => downloadFile(cleanedCsv, `cleaned_${file?.name || 'data.csv'}`, 'text/csv')}
                    className={`px-3.5 py-2 text-[12px] ${TOOL_SECONDARY_BTN}`}
                  >
                    Download CSV
                  </button>
                )}
                {cleanedJson && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        cleanedJson,
                        `cleaned_${file?.name?.replace(/\.[^/.]+$/, '') || 'data'}.json`,
                        'application/json'
                      )
                    }
                    className={`px-3.5 py-2 text-[12px] ${TOOL_SECONDARY_BTN}`}
                  >
                    Download JSON
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCleanModal(false)}
                  className={`px-4 py-2 text-[13px] ${TOOL_SECONDARY_BTN}`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteClean}
                  disabled={cleaning}
                  className={`flex items-center gap-1.5 px-5 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
                >
                  {cleaning ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  <span>{cleaning ? 'Cleaning...' : 'Run Transformations'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ==========================================
// 10. PERSISTENT NOTES VIEW
// ==========================================

export function NotesView({ dark: _dark = true }: { dark?: boolean }) {
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeNote, setActiveNote] = useState<NoteItem | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('General')
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadNotes = async () => {
    setLoading(true)
    try {
      const res = await api.listNotes()
      setNotes(res.notes)
      if (res.notes.length > 0 && !activeNote) {
        selectNote(res.notes[0])
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotes()
  }, [])

  const selectNote = (n: NoteItem) => {
    setActiveNote(n)
    setTitle(n.title)
    setContent(n.content)
    setCategory(n.category)
  }

  const handleCreate = async () => {
    setSaving(true)
    try {
      const newNote = await api.createNote({
        title: 'Untitled Note',
        content: '',
        category: 'General',
      })
      setNotes((prev) => [newNote, ...prev])
      selectNote(newNote)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create note')
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async () => {
    if (!activeNote) return
    setSaving(true)
    try {
      const updated = await api.updateNote(activeNote.id, { title, content, category })
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
      setActiveNote(updated)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save note')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.deleteNote(id)
      const remaining = notes.filter((n) => n.id !== id)
      setNotes(remaining)
      if (activeNote?.id === id) {
        if (remaining.length > 0) selectNote(remaining[0])
        else {
          setActiveNote(null)
          setTitle('')
          setContent('')
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete note')
    }
  }

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex flex-1 flex-col space-y-4 overflow-hidden bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
            <StickyNote size={20} className="text-[var(--accent-text)]" />
            <span>Notes</span>
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)]">
            Create, categorize, search, and edit Markdown notes saved to your account.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreate}
          disabled={saving}
          className={`flex items-center gap-2 px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
        >
          <Plus size={15} />
          <span>New Note</span>
        </button>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden md:flex-row">
        <div className="flex max-h-[220px] w-full shrink-0 flex-col space-y-3 overflow-hidden border-b border-[var(--border-subtle)] pb-3 md:max-h-none md:w-72 md:border-b-0 md:border-r md:pb-0 md:pr-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 ${TOOL_INPUT}`}>
            <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
            />
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {loading ? (
              <p className="py-4 text-center text-[12.5px] text-[var(--text-secondary)]">Loading notes...</p>
            ) : filteredNotes.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-[var(--text-secondary)]">No notes found</p>
            ) : (
              filteredNotes.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => selectNote(n)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    activeNote?.id === n.id
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                      {n.title || 'Untitled Note'}
                    </span>
                    <span className="shrink-0 rounded border border-[var(--accent-border)] bg-[var(--bg-app)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                      {n.category}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11.5px] text-[var(--text-secondary)]">
                    {n.content || 'Empty note...'}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col space-y-3 overflow-hidden">
          {activeNote ? (
            <>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Note Title"
                  className={`min-w-[180px] flex-1 px-3.5 py-2 text-[15px] font-semibold ${TOOL_INPUT}`}
                />
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category"
                  className={`w-36 px-3 py-2 text-[12.5px] ${TOOL_INPUT}`}
                />
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className={`px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(activeNote.id)}
                  aria-label="Delete note"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-700 dark:text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your note content in Markdown..."
                className={`min-h-[240px] flex-1 resize-none p-4 font-mono text-[13.5px] leading-relaxed ${TOOL_INPUT}`}
              />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-center">
              <p className="text-[13.5px] text-[var(--text-secondary)]">
                Select or create a note to begin writing.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ==========================================
// 12. EMAIL GENERATOR VIEW
// ==========================================

export function EmailGeneratorView({ dark: _dark = true }: { dark?: boolean }) {
  const [purpose, setPurpose] = useState('Job Application & Follow-Up')
  const [recipient, setRecipient] = useState('Hiring Manager / Tech Lead')
  const [tone, setTone] = useState('Professional & Concise')
  const [context, setContext] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    if (!context.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.generateEmail({
        purpose,
        recipient_type: recipient,
        tone,
        context: context.trim(),
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Email generation failed')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(`Subject: ${result.subject}\n\n${result.body}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
          <Mail size={20} className="text-[var(--accent-text)]" />
          <span>Email Generator</span>
        </h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Draft clear professional emails, meeting requests, updates, and follow-ups.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="space-y-4 md:col-span-1">
          <div>
            <label htmlFor="email-purpose" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Purpose
            </label>
            <select
              id="email-purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className={`w-full px-3 py-2 text-[13px] ${TOOL_INPUT}`}
            >
              <option>Job Application &amp; Follow-Up</option>
              <option>Meeting Request / Scheduling</option>
              <option>Cold Outreach &amp; Networking</option>
              <option>Executive Project Update</option>
              <option>Formal Apology &amp; Resolution</option>
              <option>Leave / Out of Office Notice</option>
              <option>Client Proposal &amp; Pitch</option>
            </select>
          </div>

          <div>
            <label htmlFor="email-recipient" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Recipient
            </label>
            <input
              id="email-recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="e.g. VP of Engineering, Recruiter"
              className={`w-full px-3.5 py-2 text-[13px] ${TOOL_INPUT}`}
            />
          </div>

          <div>
            <label htmlFor="email-tone" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Tone
            </label>
            <select
              id="email-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className={`w-full px-3 py-2 text-[13px] ${TOOL_INPUT}`}
            >
              <option>Professional &amp; Concise</option>
              <option>Warm &amp; Friendly</option>
              <option>Formal Executive</option>
              <option>Assertive &amp; Persuasive</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !context.trim()}
            className={`flex w-full items-center justify-center gap-2 py-2.5 text-[13px] ${TOOL_PRIMARY_BTN}`}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Generate Email'}
          </button>
        </div>

        <div className="space-y-4 md:col-span-2">
          <div>
            <label htmlFor="email-context" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Context &amp; Talking Points
            </label>
            <textarea
              id="email-context"
              rows={5}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Describe the background, dates, accomplishments, or specific requests..."
              className={`w-full resize-none p-3.5 text-[13px] ${TOOL_INPUT}`}
            />
          </div>

          {result && (
            <div className={`space-y-4 p-5 ${TOOL_CARD}`}>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                  Draft Preview
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] ${TOOL_SECONDARY_BTN}`}
                >
                  {copied ? <Check size={14} className="text-[var(--status-success)]" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Email'}</span>
                </button>
              </div>

              <div>
                <span className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Subject</span>
                <p className="mt-0.5 text-[15px] font-semibold text-[var(--text-primary)]">{result.subject}</p>
              </div>

              <div className="whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                {result.body}
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}
    </div>
  )
}

// ==========================================
// 13. VOICE ASSISTANT VIEW
// ==========================================

export type VoiceState = 'IDLE' | 'LISTENING' | 'THINKING' | 'SPEAKING' | 'INTERRUPTED' | 'ERROR' | 'UNSUPPORTED'

export function VoiceAssistantView({ dark: _dark = true }: { dark?: boolean }) {
  const [state, setState] = useState<VoiceState>('IDLE')
  const [transcript, setTranscript] = useState('')
  const [, setAiReply] = useState('')
  const [statusMessage, setStatusMessage] = useState('Click microphone to speak')
  const [voiceConvId, setVoiceConvId] = useState<number | null>(null)
  const [voiceHistory, setVoiceHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string; time: string }>>([])
  const [continuousMode, setContinuousMode] = useState(true)
  const [audioUnlocked, setAudioUnlocked] = useState(false)

  const recognitionRef = useRef<any>(null)
  const isInterruptedRef = useRef(false)
  const currentTranscriptRef = useRef('')
  const continuousModeRef = useRef(true)
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const stateRef = useRef<VoiceState>('IDLE')
  const voiceConvIdRef = useRef<number | null>(null)
  const ttsPingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    stateRef.current = state
  }, [state])
  useEffect(() => {
    voiceConvIdRef.current = voiceConvId
  }, [voiceConvId])
  useEffect(() => {
    continuousModeRef.current = continuousMode
  }, [continuousMode])

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition || !('speechSynthesis' in window)) {
      setState('UNSUPPORTED')
      stateRef.current = 'UNSUPPORTED'
      setStatusMessage('Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.')
      return
    }

    const loadVoices = () => window.speechSynthesis.getVoices()
    loadVoices()
    if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices
    }

    api
      .listConversations()
      .then((res) => {
        if (res.conversations.length > 0) {
          setVoiceConvId(res.conversations[0].id)
          voiceConvIdRef.current = res.conversations[0].id
        } else {
          api
            .createConversation('Voice Assistant Session')
            .then((c) => {
              setVoiceConvId(c.id)
              voiceConvIdRef.current = c.id
            })
            .catch(() => {})
        }
      })
      .catch(() => {})

    return () => {
      if (ttsPingIntervalRef.current) clearInterval(ttsPingIntervalRef.current)
      if (currentUtteranceRef.current) {
        currentUtteranceRef.current.onend = null
        currentUtteranceRef.current.onerror = null
        currentUtteranceRef.current = null
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {}
      }
    }
  }, [])

  const ensureAudioUnlocked = () => {
    if (audioUnlocked) return
    try {
      const unlock = new SpeechSynthesisUtterance(' ')
      unlock.volume = 0
      window.speechSynthesis.speak(unlock)
      setAudioUnlocked(true)
    } catch {}
  }

  const stopTtsPing = () => {
    if (ttsPingIntervalRef.current) {
      clearInterval(ttsPingIntervalRef.current)
      ttsPingIntervalRef.current = null
    }
  }

  const interruptSpeech = () => {
    isInterruptedRef.current = true
    stopTtsPing()
    if (currentUtteranceRef.current) {
      currentUtteranceRef.current.onend = null
      currentUtteranceRef.current.onerror = null
      currentUtteranceRef.current = null
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setState('INTERRUPTED')
    stateRef.current = 'INTERRUPTED'
    setStatusMessage('Speech interrupted. Ready for your next command.')
    if (continuousModeRef.current) {
      setTimeout(() => startListening(), 400)
    }
  }

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setState('UNSUPPORTED')
      stateRef.current = 'UNSUPPORTED'
      setStatusMessage('Speech recognition not available.')
      return
    }

    if (stateRef.current === 'SPEAKING') {
      interruptSpeech()
      return
    }

    ensureAudioUnlocked()

    try {
      isInterruptedRef.current = false
      currentTranscriptRef.current = ''
      setTranscript('')

      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = 'en-US'

      recognition.onstart = () => {
        setState('LISTENING')
        stateRef.current = 'LISTENING'
        setStatusMessage('Listening to your voice... Speak naturally.')
      }

      recognition.onresult = (event: any) => {
        let accumulated = ''
        for (let i = 0; i < event.results.length; ++i) {
          accumulated += event.results[i][0].transcript
        }
        currentTranscriptRef.current = accumulated
        setTranscript(accumulated)
      }

      recognition.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          setState('ERROR')
          stateRef.current = 'ERROR'
          setStatusMessage('Microphone access denied. Please grant microphone permissions.')
        } else if (event.error === 'no-speech') {
          setState('IDLE')
          stateRef.current = 'IDLE'
          setStatusMessage('No speech detected. Click microphone to speak.')
        } else if (event.error !== 'aborted') {
          setState('ERROR')
          stateRef.current = 'ERROR'
          setStatusMessage(`Voice error: ${event.error}`)
        }
      }

      recognition.onend = async () => {
        const userQuery = currentTranscriptRef.current.trim()
        if (userQuery) {
          setVoiceHistory((prev) => [
            ...prev,
            {
              role: 'user',
              text: userQuery,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ])
          setState('THINKING')
          stateRef.current = 'THINKING'
          setStatusMessage('Thinking & processing your request...')

          try {
            let convId = voiceConvIdRef.current
            if (!convId) {
              const newConv = await api.createConversation('Voice Interaction')
              convId = newConv.id
              setVoiceConvId(convId)
              voiceConvIdRef.current = convId
            }

            const res = await api.sendMessage(convId, userQuery, {
              use_web_search: true,
              use_memory: true,
            })

            const reply = res.assistant_message?.content || 'I processed your voice command successfully.'
            setAiReply(reply)
            setVoiceHistory((prev) => [
              ...prev,
              {
                role: 'assistant',
                text: reply,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ])
            speakReply(reply)
          } catch {
            const fallbackReply = 'I received your request and am ready for your next instruction.'
            setAiReply(fallbackReply)
            speakReply(fallbackReply)
          }
        } else {
          setState('IDLE')
          stateRef.current = 'IDLE'
          setStatusMessage('Ready. Click microphone to speak.')
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setState('ERROR')
      stateRef.current = 'ERROR'
      setStatusMessage('Microphone initialization failed.')
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
    }
  }

  const speakReply = (text: string) => {
    if (!('speechSynthesis' in window) || isInterruptedRef.current) {
      setState('IDLE')
      stateRef.current = 'IDLE'
      setStatusMessage('Ready. Click microphone to speak.')
      return
    }

    setState('SPEAKING')
    stateRef.current = 'SPEAKING'
    setStatusMessage('Speaking response... (Click Interrupt to stop)')

    window.speechSynthesis.cancel()
    stopTtsPing()

    const cleanSpoken = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/[*#_`>|]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600)

    if (!cleanSpoken) {
      setState('IDLE')
      stateRef.current = 'IDLE'
      setStatusMessage('Ready. Click microphone to speak.')
      return
    }

    const utterance = new SpeechSynthesisUtterance(cleanSpoken)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.volume = 1.0

    try {
      const voices = window.speechSynthesis.getVoices()
      if (voices.length > 0) {
        const naturalVoice =
          voices.find(
            (v) =>
              v.lang.startsWith('en') &&
              (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Jenny'))
          ) ||
          voices.find((v) => v.lang.startsWith('en-US')) ||
          voices.find((v) => v.lang.startsWith('en'))
        if (naturalVoice) utterance.voice = naturalVoice
      }
    } catch (err) {
      console.warn('Voice lookup exception:', err)
    }

    currentUtteranceRef.current = utterance

    utterance.onend = () => {
      stopTtsPing()
      currentUtteranceRef.current = null
      if (!isInterruptedRef.current) {
        if (continuousModeRef.current) {
          setState('LISTENING')
          stateRef.current = 'LISTENING'
          setStatusMessage('Listening for your next query...')
          setTimeout(() => startListening(), 300)
        } else {
          setState('IDLE')
          stateRef.current = 'IDLE'
          setStatusMessage('Ready. Click microphone to speak.')
        }
      }
    }

    utterance.onerror = (e) => {
      if ((e as any).error === 'interrupted' || (e as any).error === 'canceled') return
      stopTtsPing()
      currentUtteranceRef.current = null
      setState('IDLE')
      stateRef.current = 'IDLE'
      setStatusMessage('Ready. Click microphone to speak.')
    }

    window.speechSynthesis.speak(utterance)
    ttsPingIntervalRef.current = setInterval(() => {
      if (stateRef.current === 'SPEAKING' && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause()
        window.speechSynthesis.resume()
      } else if (stateRef.current !== 'SPEAKING') {
        stopTtsPing()
      }
    }, 10000)
  }

  const handleMicClick = () => {
    ensureAudioUnlocked()
    if (stateRef.current === 'LISTENING') {
      stopListening()
    } else if (stateRef.current === 'SPEAKING') {
      interruptSpeech()
    } else {
      startListening()
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-between overflow-y-auto bg-[var(--bg-app)] p-6 text-center">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-between space-y-6">
        <div>
          <h2 className="flex items-center justify-center gap-2 text-[22px] font-semibold text-[var(--text-primary)]">
            <Mic size={22} className="text-[var(--accent-text)]" />
            <span>Voice Assistant</span>
          </h2>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            Conversational speech recognition and spoken AI replies with interruption support.
          </p>
        </div>

        <div className="flex flex-col items-center space-y-5">
          <div className="relative">
            {state === 'LISTENING' && (
              <div className="absolute -inset-3 rounded-full bg-red-500/20 animate-pulse" />
            )}
            {state === 'SPEAKING' && (
              <div className="absolute -inset-3 rounded-full bg-emerald-500/20 animate-pulse" />
            )}

            <button
              type="button"
              onClick={handleMicClick}
              disabled={state === 'UNSUPPORTED'}
              aria-label="Toggle voice assistant microphone"
              className={`relative flex h-28 w-28 items-center justify-center rounded-full text-white shadow-[var(--shadow-lg)] transition-transform ${
                state === 'LISTENING'
                  ? 'scale-105 bg-red-600'
                  : state === 'SPEAKING'
                    ? 'bg-emerald-600'
                    : state === 'THINKING'
                      ? 'bg-amber-600'
                      : state === 'ERROR'
                        ? 'bg-rose-700'
                        : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)]'
              } disabled:opacity-50`}
            >
              {state === 'THINKING' ? <Loader2 size={36} className="animate-spin" /> : <Mic size={36} />}
            </button>
          </div>

          <div className="max-w-md space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="inline-block rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                STATE: {state}
              </span>

              {state === 'SPEAKING' && (
                <button
                  type="button"
                  onClick={interruptSpeech}
                  className="rounded-full border border-red-500/40 bg-red-500/15 px-3 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300"
                >
                  Interrupt Speaking
                </button>
              )}
            </div>
            <p className="text-[13.5px] font-medium text-[var(--text-primary)]">{statusMessage}</p>

            <label className="flex cursor-pointer items-center justify-center gap-2 pt-1 text-[12px] text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={continuousMode}
                onChange={(e) => setContinuousMode(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>Continuous Conversation Mode (Listen after speaking)</span>
            </label>
          </div>
        </div>

        <div className="w-full space-y-3">
          {transcript && (
            <div className="w-full rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 text-left">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                Live Speech Recognition
              </span>
              <p className="mt-1 text-[14px] font-medium text-[var(--text-primary)]">{transcript}</p>
            </div>
          )}

          {voiceHistory.length > 0 && (
            <div className={`max-h-60 w-full space-y-3 overflow-y-auto p-4 text-left ${TOOL_CARD}`}>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Session Transcript
                </span>
                <button
                  type="button"
                  onClick={() => setVoiceHistory([])}
                  className="text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              </div>
              {voiceHistory.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        item.role === 'user'
                          ? 'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border border-emerald-600/30 bg-emerald-500/10 text-[var(--status-success)]'
                      }`}
                    >
                      {item.role === 'user' ? 'You' : 'SarojAstra AI'}
                    </span>
                    <span className="text-[10.5px] text-[var(--text-muted)]">{item.time}</span>
                  </div>
                  <p className="pl-1 text-[13px] leading-relaxed text-[var(--text-primary)]">{item.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ==========================================
// 14. PROMPT LIBRARY VIEW
// ==========================================

const PROMPT_CATEGORIES = [
  'All',
  'Favorites',
  'Development',
  'Artificial Intelligence & Machine Learning',
  'Education & Learning',
  'Career & Placement',
  'Business & Productivity',
  'Data & Research',
  'Creative & Content',
] as const

const PROMPT_SELECT_CATEGORIES = [
  'Development',
  'Artificial Intelligence & Machine Learning',
  'Education & Learning',
  'Career & Placement',
  'Business & Productivity',
  'Data & Research',
  'Creative & Content',
] as const

function extractPlaceholders(promptText: string): string[] {
  const matches = promptText.match(/\[[^\]]{2,48}\]/g) || []
  return Array.from(new Set(matches))
}

export function PromptLibraryView({
  onUsePrompt,
}: {
  dark?: boolean
  onUsePrompt?: (text: string) => void
}) {
  const [prompts, setPrompts] = useState<PromptItem[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState<string>('All')
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editingPromptId, setEditingPromptId] = useState<number | null>(null)
  const [detailPrompt, setDetailPrompt] = useState<PromptItem | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [text, setText] = useState('')
  const [cat, setCat] = useState<string>('Development')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadPrompts = async () => {
    setLoading(true)
    try {
      const res = await api.listPrompts()
      setPrompts(res.prompts)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load prompt library')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPrompts()
  }, [])

  const openCreateModal = () => {
    setModalMode('create')
    setEditingPromptId(null)
    setTitle('')
    setDescription('')
    setText('')
    setCat(
      PROMPT_SELECT_CATEGORIES.includes(categoryFilter as (typeof PROMPT_SELECT_CATEGORIES)[number])
        ? categoryFilter
        : 'Development'
    )
  }

  const openEditModal = (p: PromptItem) => {
    setModalMode('edit')
    setEditingPromptId(p.id)
    setTitle(p.title)
    setDescription(p.description || '')
    setText(p.prompt_text)
    setCat(p.category || 'Development')
  }

  const handleSaveModal = async () => {
    if (!title.trim() || !text.trim()) return
    setSaving(true)
    setError(null)
    try {
      if (modalMode === 'edit' && editingPromptId !== null) {
        const updated = await api.updatePrompt(editingPromptId, {
          title: title.trim(),
          description: description.trim() || undefined,
          prompt_text: text.trim(),
          category: cat,
        })
        setPrompts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
        if (detailPrompt?.id === updated.id) setDetailPrompt(updated)
      } else {
        const created = await api.createPrompt({
          title: title.trim(),
          description: description.trim() || undefined,
          prompt_text: text.trim(),
          category: cat,
        })
        setPrompts((prev) => [created, ...prev])
      }
      setModalMode(null)
      setEditingPromptId(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save prompt')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleFavorite = async (p: PromptItem) => {
    try {
      const updated = await api.updatePrompt(p.id, { is_favorite: !p.is_favorite })
      setPrompts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      if (detailPrompt?.id === updated.id) setDetailPrompt(updated)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update favorite status')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.deletePrompt(id)
      setPrompts((prev) => prev.filter((p) => p.id !== id))
      if (detailPrompt?.id === id) setDetailPrompt(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete prompt')
    }
  }

  const handleCopy = (id: number, promptText: string) => {
    navigator.clipboard.writeText(promptText)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filtered = prompts.filter((p) => {
    const matchCat =
      categoryFilter === 'All'
        ? true
        : categoryFilter === 'Favorites'
          ? p.is_favorite
          : p.category.toLowerCase() === categoryFilter.toLowerCase()
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.prompt_text.toLowerCase().includes(q)
    return matchCat && matchSearch
  })

  return (
    <div className="flex w-full flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
            <Bookmark size={20} className="text-[var(--accent-text)]" />
            <span>Prompt Library</span>
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Curated and custom prompt templates across 7 domains. Inspect placeholders, favorite templates, edit, copy, or launch directly in AI Chat.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className={`flex items-center gap-1.5 px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
        >
          <Plus size={15} />
          <span>New Prompt</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {PROMPT_CATEGORIES.map((c) => {
            const count =
              c === 'All'
                ? prompts.length
                : c === 'Favorites'
                  ? prompts.filter((p) => p.is_favorite).length
                  : prompts.filter((p) => p.category.toLowerCase() === c.toLowerCase()).length
            return (
              <button
                type="button"
                key={c}
                onClick={() => setCategoryFilter(c)}
                className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  categoryFilter === c
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {c} ({count})
              </button>
            )
          })}
        </div>

        <div className={`flex w-full shrink-0 items-center gap-2 px-3 py-1.5 lg:w-64 ${TOOL_INPUT}`}>
          <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search prompts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-[var(--accent-text)]" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-14 text-center">
          <Bookmark size={34} className="mb-3 text-[var(--text-muted)]" />
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">No matching prompts</p>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Try switching category tabs or create a new reusable template.
          </p>
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const placeholders = extractPlaceholders(p.prompt_text)
            return (
              <div key={p.id} className={`flex flex-col justify-between space-y-3 p-5 ${TOOL_CARD}`}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-semibold uppercase text-[var(--accent-text)]">
                      {p.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(p)}
                        aria-label={`Favorite prompt ${p.title}`}
                        title={p.is_favorite ? 'Remove favorite' : 'Mark favorite'}
                        className={`rounded p-1 transition-colors ${
                          p.is_favorite
                            ? 'text-amber-500'
                            : 'text-[var(--text-muted)] hover:text-amber-500'
                        }`}
                      >
                        <Star size={14} fill={p.is_favorite ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailPrompt(p)}
                        aria-label={`View prompt ${p.title}`}
                        title="View details"
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        aria-label={`Edit prompt ${p.title}`}
                        title="Edit prompt"
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        aria-label={`Delete prompt ${p.title}`}
                        title="Delete prompt"
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--status-error)]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailPrompt(p)}
                    className="mt-2.5 block text-left text-[15px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors"
                  >
                    {p.title}
                  </button>
                  {p.description && <p className="mt-1 text-[12.5px] leading-snug text-[var(--text-secondary)]">{p.description}</p>}
                  {placeholders.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {placeholders.slice(0, 4).map((ph) => (
                        <span
                          key={ph}
                          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-secondary)]"
                        >
                          {ph}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2.5 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 font-mono text-[12px] leading-relaxed text-[var(--text-primary)]">
                    {p.prompt_text}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleCopy(p.id, p.prompt_text)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] ${TOOL_SECONDARY_BTN}`}
                  >
                    {copiedId === p.id ? <Check size={13} className="text-[var(--status-success)]" /> : <Copy size={13} />}
                    <span>{copiedId === p.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  {onUsePrompt && (
                    <button
                      type="button"
                      onClick={() => onUsePrompt(p.prompt_text)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] ${TOOL_PRIMARY_BTN}`}
                    >
                      <Send size={13} />
                      <span>Use in Chat</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {detailPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setDetailPrompt(null)}
        >
          <div
            className="w-full max-w-2xl space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-[var(--shadow-lg)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--accent-text)]">
                  {detailPrompt.category}
                </span>
                <h3 className="mt-2 text-[18px] font-semibold">{detailPrompt.title}</h3>
                {detailPrompt.description && (
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{detailPrompt.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailPrompt(null)}
                aria-label="Close prompt details"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 font-mono text-[12.5px] leading-relaxed">
              {detailPrompt.prompt_text}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailPrompt
                    setDetailPrompt(null)
                    openEditModal(target)
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] ${TOOL_SECONDARY_BTN}`}
                >
                  <Pencil size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(detailPrompt.id, detailPrompt.prompt_text)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] ${TOOL_SECONDARY_BTN}`}
                >
                  {copiedId === detailPrompt.id ? <Check size={13} className="text-[var(--status-success)]" /> : <Copy size={13} />}
                  <span>{copiedId === detailPrompt.id ? 'Copied' : 'Copy Prompt'}</span>
                </button>
              </div>
              {onUsePrompt && (
                <button
                  type="button"
                  onClick={() => {
                    const textToUse = detailPrompt.prompt_text
                    setDetailPrompt(null)
                    onUsePrompt(textToUse)
                  }}
                  className={`flex items-center gap-1.5 px-4 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
                >
                  <Send size={13} />
                  <span>Use in AI Chat</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-[var(--shadow-lg)]">
            <h3 className="text-[16px] font-semibold">
              {modalMode === 'edit' ? 'Edit Prompt Template' : 'Add Custom Prompt Template'}
            </h3>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Prompt Title"
              className={`w-full px-3.5 py-2 text-[13px] ${TOOL_INPUT}`}
            />
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className={`w-full px-3 py-2 text-[13px] ${TOOL_INPUT}`}
            >
              {PROMPT_SELECT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Use case and skill level (optional)"
              className={`w-full px-3.5 py-2 text-[13px] ${TOOL_INPUT}`}
            />
            <textarea
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Prompt template text (use placeholders like [Topic], [Code], [Dataset])..."
              className={`w-full resize-none p-3.5 font-mono text-[13px] ${TOOL_INPUT}`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className={`px-4 py-2 text-[13px] ${TOOL_SECONDARY_BTN}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveModal}
                disabled={saving || !title.trim() || !text.trim()}
                className={`px-5 py-2 text-[13px] ${TOOL_PRIMARY_BTN}`}
              >
                {saving ? 'Saving...' : modalMode === 'edit' ? 'Update Template' : 'Save Template'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ==========================================
// 15. CONVERSATION HISTORY VIEW
// ==========================================

export function HistoryView({
  onSelectConversation,
}: {
  dark?: boolean
  onSelectConversation?: (id: number) => void
}) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.listConversations()
      setConversations(res.conversations)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load conversation history')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await api.deleteConversation(id)
      setConversations((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete conversation')
    }
  }

  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="flex flex-1 flex-col space-y-6 overflow-y-auto bg-[var(--bg-app)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
            <History size={20} className="text-[var(--accent-text)]" />
            <span>Chat History</span>
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Search, resume, or remove past conversations across your account.
          </p>
        </div>
        <div className={`flex w-full items-center gap-2 px-3 py-1.5 sm:w-64 ${TOOL_INPUT}`}>
          <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className={TOOL_ERROR}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-[var(--accent-text)]" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-14 text-center">
          <History size={34} className="mb-3 text-[var(--text-muted)]" />
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">No past conversations found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => onSelectConversation?.(c.id)}
              className={`flex cursor-pointer items-center justify-between p-4 transition-colors hover:border-[var(--accent)] ${TOOL_CARD}`}
            >
              <div className="min-w-0 pr-3">
                <h4 className="truncate text-[14px] font-semibold text-[var(--text-primary)]">{c.title}</h4>
                <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                  Last activity: {new Date(c.updated_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => handleDelete(c.id, e)}
                aria-label={`Delete ${c.title}`}
                className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--status-error)] transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
