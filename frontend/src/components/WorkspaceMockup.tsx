import { useState } from 'react'
import {
  MessageSquare,
  FileText,
  Code2,
  Plus,
  Search,
  Globe,
  Layers,
  Brain,
  BarChart3,
  ScanText,
  Sparkles,
} from 'lucide-react'
import LogoMark from './LogoMark'
import { useTheme } from '../lib/theme'

type WorkspaceTab = 'chat' | 'rag' | 'tools'

const TABS: { id: WorkspaceTab; label: string; icon: typeof MessageSquare }[] = [
  { id: 'chat', label: 'AI Chat & Streaming', icon: MessageSquare },
  { id: 'rag', label: 'Document RAG', icon: FileText },
  { id: 'tools', label: 'AI Tools Suite', icon: Code2 },
]

export default function WorkspaceMockup() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat')
  const { isDark } = useTheme()

  return (
    <section id="workspace" className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-24">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-6">
        <div className="max-w-[65ch]">
          <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
            Inside the SarojAstra workspace
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
            Every core workflow lives in one structured interface. AI Tools stay clearly separated from your conversation history, while model routing, web search, and document RAG remain one click away.
          </p>
        </div>

        {/* Interactive view switcher */}
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Workspace preview modes">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors ${active
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Faithful interactive workspace shell preview */}
        <div className="mt-6 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-app)] shadow-[var(--shadow-lg)]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Sidebar mirroring real logged-in structure */}
            <aside className="hidden lg:flex lg:col-span-3 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4">
              <div className="border-b border-[var(--border-subtle)] pb-3">
                <LogoMark size={30} variant="logo" dark={isDark} />
              </div>

              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-2 text-[12.5px] font-semibold text-white">
                  <Plus size={14} />
                  <span>New Chat</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-muted)]">
                  <Search size={13} />
                  <span>Search workspace...</span>
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                <p className="mb-2 px-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  AI Tools
                </p>
                <div className="space-y-0.5 text-[12.5px]">
                  {[
                    { id: 'rag', label: 'Documents & RAG', icon: FileText },
                    { id: 'tools', label: 'Code Assistant', icon: Code2 },
                    { id: 'data', label: 'Data Analyzer', icon: BarChart3 },
                    { id: 'ocr', label: 'OCR Engine', icon: ScanText },
                    { id: 'memory', label: 'Memory', icon: Brain },
                  ].map((item) => {
                    const Icon = item.icon
                    const highlighted =
                      (activeTab === 'rag' && item.id === 'rag') ||
                      (activeTab === 'tools' && item.id === 'tools')
                    return (
                      <div
                        key={item.label}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${highlighted
                          ? 'bg-[var(--sidebar-item-active)] font-medium text-[var(--accent-text)]'
                          : 'text-[var(--text-secondary)]'
                          }`}
                      >
                        <Icon size={13} />
                        <span>{item.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                <p className="mb-2 px-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Chat History
                </p>
                <div className="space-y-0.5 text-[12.5px]">
                  {[
                    'FastAPI SSE streaming review',
                    'Q3 dataset outlier audit',
                    'Kubernetes ingress notes',
                  ].map((title, idx) => (
                    <div
                      key={title}
                      className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${activeTab === 'chat' && idx === 0
                        ? 'bg-[var(--sidebar-item-active)] font-medium text-[var(--accent-text)]'
                        : 'text-[var(--text-secondary)]'
                        }`}
                    >
                      <MessageSquare size={12} className="shrink-0" />
                      <span className="truncate">{title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            {/* Main canvas per selected tab */}
            <div className="lg:col-span-9 flex flex-col bg-[var(--bg-app)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3">
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {TABS.find((t) => t.id === activeTab)?.label}
                </span>
                <span className="text-[11.5px] font-mono text-[var(--text-muted)]">
                  {activeTab === 'chat' && 'Model: Auto (Cloud + Ollama)'}
                  {activeTab === 'rag' && 'Index: Full-PDF Vector + Lexical'}
                  {activeTab === 'tools' && 'Specialized Workspace Tools'}
                </span>
              </div>

              <div className="min-h-[340px] p-5 sm:p-6">
                {activeTab === 'chat' && (
                  <div className="space-y-5">
                    <div className="flex justify-end">
                      <div className="max-w-[78%] rounded-xl rounded-tr-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-[13.5px] text-[var(--text-primary)]">
                        Summarize the retry policy in our backend API client and check if timeouts are configurable.
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
                      <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
                        Request timeout and AbortController configuration
                      </p>
                      <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        Standard API calls in <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px] text-[var(--text-primary)]">api.ts</code> default to 180,000 ms via <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px] text-[var(--text-primary)]">AbortController</code>, while Ollama inference timeouts are read from <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px] text-[var(--text-primary)]">OLLAMA_TIMEOUT_SECONDS</code>.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1 text-[11.5px]">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                          <Globe size={12} /> Web Search: Optional
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                          <Layers size={12} /> Document RAG: Active
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                          <Brain size={12} /> Memory: Enabled
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'rag' && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                    <div className="space-y-2 md:col-span-5">
                      <p className="text-[12px] font-semibold text-[var(--text-muted)]">Indexed Documents</p>
                      {[
                        { name: 'architecture-overview.pdf', meta: 'PDF - 1.8 MB - 42 chunks', selected: true },
                        { name: 'incident-postmortem.docx', meta: 'DOCX - 420 KB - 14 chunks', selected: false },
                        { name: 'benchmark-results.csv', meta: 'CSV - 115 KB - 8 chunks', selected: false },
                      ].map((doc) => (
                        <div
                          key={doc.name}
                          className={`rounded-lg border p-3 ${doc.selected
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                            }`}
                        >
                          <p className="text-[13px] font-medium text-[var(--text-primary)]">{doc.name}</p>
                          <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">{doc.meta}</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 md:col-span-7 space-y-3">
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                        <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                          Grounded Document Q&A
                        </span>
                        <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                          Executive Summary Ready
                        </span>
                      </div>
                      <p className="text-[12.5px] font-medium text-[var(--text-primary)]">
                        Query: What chunk size and overlap settings does the ingestion pipeline use?
                      </p>
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                        Documents are segmented at 900 characters with a 120-character overlap and top-15 chunk retrieval per query, preserving section context for accurate citations.
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'tools' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {[
                      { name: 'Code Assistant', desc: 'Explain, refactor, debug Python AST, and generate unit tests.' },
                      { name: 'Data Analyzer', desc: 'Deterministic CSV/JSON stats, IQR outlier detection, and export.' },
                      { name: 'Image Analyzer & OCR', desc: 'Inspect diagrams or extract raw text from PDFs and screenshots.' },
                      { name: 'Resume & Interview', desc: '29-section ATS scoring and step-by-step rubric interview practice.' },
                      { name: 'YouTube Summarizer', desc: 'Caption extraction with structured chapter takeaways.' },
                      { name: 'Markdown Notes', desc: 'Persistent workspace notes with search and category tags.' },
                    ].map((tool) => (
                      <div
                        key={tool.name}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                      >
                        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--text-primary)]">
                          <Sparkles size={14} className="text-[var(--accent-text)]" />
                          <span>{tool.name}</span>
                        </div>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                          {tool.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
