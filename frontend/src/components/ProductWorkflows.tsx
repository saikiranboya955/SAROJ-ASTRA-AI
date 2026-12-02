import { useState } from 'react'
import { FileText, Globe, Brain, ExternalLink, Search } from 'lucide-react'

const RAG_SAMPLES = [
  {
    id: 'spec',
    filename: 'distributed_cache_spec.pdf',
    meta: 'PDF - 18 pages - 34 indexed chunks',
    question: 'How does the service prevent stale reads after cache invalidation?',
    answer:
      'Page 7 specifies write-through invalidation paired with a 150 ms lease window. Followers reject stale version tokens and fall back to primary storage until replication catches up.',
    chunk:
      'Section 3.2 (Page 7): Write operations invalidate primary keys synchronously and broadcast a monotonic version epoch to regional read replicas.',
  },
  {
    id: 'audit',
    filename: 'quarterly_metrics_2026.csv',
    meta: 'CSV - 420 rows - 12 indexed chunks',
    question: 'Summarize the main operational bottleneck reported in the file.',
    answer:
      'Rows 112-184 show ingestion latency spiking during batch PDF parsing when concurrent uploads exceed 25 MB, prompting the move to chunked streaming ingestion.',
    chunk:
      'Chunk 4 (Batch Ingestion Summary): Peak worker saturation occurred during unbuffered file reads; chunked 900-char segmentation reduced memory spikes.',
  },
]

const MEMORY_ENTRIES = [
  { key: 'Primary Stack', value: 'Python, FastAPI, React, TypeScript, SQLAlchemy' },
  { key: 'Code Style', value: 'Concise typed helpers, explicit error handling, no unused abstractions' },
  { key: 'Deployment Mode', value: 'Local Ollama when offline, Groq or Gemini when online' },
]

export default function ProductWorkflows() {
  const [selectedRag, setSelectedRag] = useState(RAG_SAMPLES[0].id)
  const activeSample = RAG_SAMPLES.find((s) => s.id === selectedRag) ?? RAG_SAMPLES[0]

  return (
    <>
      {/* Section 4: Document Intelligence & RAG Workflow (Horizontal 4-stage pipeline + Interactive Q&A) */}
      <section
        id="document-intelligence"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-6">
          <div className="max-w-[65ch]">
            <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
              Document intelligence and RAG workflow
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Upload technical specifications, research papers, or structured datasets. SarojAstra chunks, indexes, and retrieves relevant passages so answers stay grounded in your files.
            </p>
          </div>

          {/* 4-stage horizontal workflow band */}
          <div className="mt-10 grid grid-cols-1 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              { title: 'Ingest Files', desc: 'Upload PDF, DOCX, TXT, MD, CSV, or JSON up to 25 MB.' },
              { title: 'Chunk & Embed', desc: 'Split content into 900-char segments with 120-char overlap.' },
              { title: 'Retrieve Top-K', desc: 'Select the 15 most relevant chunks per user query.' },
              { title: 'Answer & Summarize', desc: 'Generate grounded Q&A responses or executive summaries.' },
            ].map((stage, idx) => (
              <div key={stage.title} className={`p-5 ${idx >= 2 ? 'sm:border-t lg:border-t-0 border-[var(--border-subtle)]' : ''}`}>
                <p className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                  0{idx + 1}
                </p>
                <h3 className="mt-2 text-[15px] font-semibold text-[var(--text-primary)]">
                  {stage.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {stage.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Interactive RAG preview */}
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {RAG_SAMPLES.map((sample) => {
                const selected = sample.id === activeSample.id
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setSelectedRag(sample.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <FileText size={17} className="mt-0.5 shrink-0 text-[var(--accent-text)]" />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
                        {sample.filename}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{sample.meta}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5 sm:p-6 lg:col-span-8 space-y-4">
              <div>
                <p className="text-[12px] font-medium text-[var(--text-muted)]">Document Question</p>
                <p className="mt-1 text-[14.5px] font-semibold text-[var(--text-primary)]">
                  {activeSample.question}
                </p>
              </div>
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <p className="text-[12px] font-medium text-[var(--accent-text)]">Grounded Answer</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {activeSample.answer}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-mono text-[12px] text-[var(--text-secondary)]">
                {activeSample.chunk}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Web Search & Research Capabilities (Asymmetric 5/7 split) */}
      <section
        id="web-search"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-app)] py-16 md:py-24"
      >
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-start gap-10 px-5 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
              Live web search and citation-backed research
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Toggle Web grounding directly in the chat composer whenever a task requires current documentation, release notes, or live facts beyond static model training cutoffs.
            </p>
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5 text-[13.5px] text-[var(--text-secondary)]">
              <div className="flex items-start gap-2.5">
                <Search size={15} className="mt-1 shrink-0 text-[var(--accent-text)]" />
                <span>Checks connectivity automatically and degrades cleanly when working offline.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Globe size={15} className="mt-1 shrink-0 text-[var(--accent-text)]" />
                <span>Retrieves up to 4 verified web results within an 8-second timeout window.</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2.5">
              <span className="font-mono text-[12px] text-[var(--text-secondary)]">
                web_search_service.py
              </span>
              <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                Web Grounding On
              </span>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 font-mono text-[12px] text-[var(--text-secondary)] space-y-1.5">
                <div className="text-[var(--text-primary)]">Query: "React 18 automatic batching behavior in async handlers"</div>
                <div>Fetched 4 results (timeout: 8s)</div>
              </div>
              <div className="space-y-2.5">
                <p className="text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                  Starting in React 18, state updates inside promises, setTimeout, and native event handlers are batched automatically when using <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">createRoot</code>, reducing redundant re-renders.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['react.dev/blog/2022/03/29/react-v18', 'github.com/reactwg/react-18'].map((url) => (
                    <span
                      key={url}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-[11.5px] font-mono text-[var(--accent-text)]"
                    >
                      <ExternalLink size={11} />
                      <span>{url}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Memory & Conversation Continuity (2-column hairline ledger, no cards) */}
      <section
        id="memory"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-6">
          <div className="max-w-[65ch]">
            <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
              Memory and conversation continuity
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Stop repeating your tech stack, coding conventions, and project context in every new thread. Manage explicit memory facts and organize conversations, notes, and prompt templates seamlessly.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
            {/* Persistent Memory ledger */}
            <div className="border-t border-[var(--border-strong)] pt-5">
              <div className="flex items-center gap-2.5">
                <Brain size={17} className="text-[var(--accent-text)]" />
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Explicit Key-Value Memory
                </h3>
              </div>
              <p className="mt-1.5 text-[13.5px] text-[var(--text-secondary)]">
                Add, inspect, or remove stored preferences at any time from the Memory view.
              </p>

              <dl className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                {MEMORY_ENTRIES.map((item) => (
                  <div key={item.key} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                      {item.key}
                    </dt>
                    <dd className="text-[13px] text-[var(--text-secondary)] sm:col-span-2">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Threads, Notes & Continuity */}
            <div className="border-t border-[var(--border-strong)] pt-5">
              <div className="flex items-center gap-2.5">
                <FileText size={17} className="text-[var(--accent-text)]" />
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Threads, Notes, and Search Continuity
                </h3>
              </div>
              <p className="mt-1.5 text-[13.5px] text-[var(--text-secondary)]">
                Conversations are automatically titled, searchable via Ctrl+K, and seamlessly connected to your indexed documents, Markdown notes, and reusable prompts.
              </p>

              <ul className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-[13px]">
                <li className="flex items-center justify-between py-3">
                  <span className="font-medium text-[var(--text-primary)]">Global Search (Ctrl+K)</span>
                  <span className="text-[var(--text-secondary)]">Conversations, docs, notes, prompts, memories</span>
                </li>
                <li className="flex items-center justify-between py-3">
                  <span className="font-medium text-[var(--text-primary)]">Conversation Controls</span>
                  <span className="text-[var(--text-secondary)]">Auto-title, inline rename, pin, and delete</span>
                </li>
                <li className="flex items-center justify-between py-3">
                  <span className="font-medium text-[var(--text-primary)]">User Data Isolation</span>
                  <span className="text-[var(--text-secondary)]">Every record scoped to authenticated user ID</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
