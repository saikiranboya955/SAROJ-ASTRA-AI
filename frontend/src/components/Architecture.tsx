import { ArrowRight, Database, Lock, Cpu, Layers, Globe, Wrench } from 'lucide-react'

const ARCHITECTURE_LAYERS = [
  {
    layer: '01',
    name: 'Client Workspace',
    stack: 'React 18, TypeScript, Vite, Tailwind CSS',
    detail: 'Responsive chat streaming via SSE, specialized tool views, Document RAG, Ctrl+K global search, and synchronized light/dark theme tokens.',
    icon: Layers,
  },
  {
    layer: '02',
    name: 'API & Session Security',
    stack: 'FastAPI, HTTP-only JWT Cookies, Bcrypt',
    detail: 'Protected endpoints with user-level isolation across conversations, uploaded documents, notes, prompts, and memories.',
    icon: Lock,
  },
  {
    layer: '03',
    name: 'Orchestration & Services',
    stack: 'ModelRouter, RAGService, WebSearch, Tool Services',
    detail: 'Classifies user tasks, chunks uploaded files, runs live web queries, executes deterministic CSV/JSON statistics, and audits Python AST.',
    icon: Cpu,
  },
  {
    layer: '04',
    name: 'Inference & Persistence',
    stack: 'Ollama + Cloud Providers, SQLite + Alembic',
    detail: 'Routes inference across local Ollama models or Groq, Gemini, OpenRouter, OpenAI, and Hugging Face while storing records in SQLite.',
    icon: Database,
  },
]

export default function Architecture() {
  return (
    <section id="architecture" className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-24">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-6">
        <div className="max-w-[65ch]">
          <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
            System architecture
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
            SarojAstra AI runs on a modular FastAPI backend and React frontend designed for predictable routing, user-scoped storage, and clean separation between local and cloud execution.
          </p>
        </div>

        {/* Layered pipeline layout */}
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-4">
          {ARCHITECTURE_LAYERS.map((item, idx) => {
            const Icon = item.icon
            return (
              <div
                key={item.layer}
                className="relative flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                      LAYER {item.layer}
                    </span>
                    <Icon size={16} className="text-[var(--text-muted)]" />
                  </div>
                  <h3 className="mt-3 text-[16px] font-semibold text-[var(--text-primary)]">
                    {item.name}
                  </h3>
                  <p className="mt-1 font-mono text-[11.5px] text-[var(--accent-text)]">
                    {item.stack}
                  </p>
                  <p className="mt-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>

                {idx < ARCHITECTURE_LAYERS.length - 1 && (
                  <div className="mt-4 hidden lg:flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                    <span>Feeds into Layer 0{idx + 2}</span>
                    <ArrowRight size={12} />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Context & tool bindings strip */}
        <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Globe size={16} className="mt-0.5 shrink-0 text-[var(--accent-text)]" />
              <div>
                <p className="text-[13px] font-semibold text-[var(--text-primary)]">Web Grounding</p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Live search augmentation injected cleanly into chat prompts when enabled.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Layers size={16} className="mt-0.5 shrink-0 text-[var(--accent-text)]" />
              <div>
                <p className="text-[13px] font-semibold text-[var(--text-primary)]">Vector Document Store</p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Per-user document ingestion, chunk retrieval, and grounded Q&A endpoints.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Wrench size={16} className="mt-0.5 shrink-0 text-[var(--accent-text)]" />
              <div>
                <p className="text-[13px] font-semibold text-[var(--text-primary)]">Tool Execution Ledger</p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Specialized tools record structured outputs and operate under authenticated sessions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
