import { Link } from 'react-router-dom'
import { ArrowLeft, Terminal, Cpu, FileText, ShieldCheck, Keyboard } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function DocsPage() {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Navbar />

      <main className="mx-auto max-w-[1100px] px-5 py-12 sm:px-6 md:py-16 space-y-12">
        <div className="border-b border-[var(--border-subtle)] pb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent-text)] hover:underline"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>
          <h1 className="mt-4 text-[32px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[40px]">
            SarojAstra AI Documentation
          </h1>
          <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">
            Technical reference for running SarojAstra AI locally with Ollama, configuring cloud providers, ingesting documents for RAG, and navigating the workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[16px] font-semibold text-[var(--text-primary)]">
              <ShieldCheck size={18} className="text-[var(--accent-text)]" />
              <h2>Authentication & Sessions</h2>
            </div>
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              SarojAstra AI uses email and password authentication backed by bcrypt password hashing and HTTP-only JWT cookies (<code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">sarojastra_access_token</code>). All workspace data (conversations, documents, memories, notes, and prompts) is strictly isolated per authenticated user.
            </p>
          </section>

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[16px] font-semibold text-[var(--text-primary)]">
              <Cpu size={18} className="text-[var(--accent-text)]" />
              <h2>Hybrid Local & Cloud Models</h2>
            </div>
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              Set <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">AI_PROVIDER=auto</code> in <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">backend/.env</code> to enable automatic routing across Groq, Google Gemini, OpenRouter, OpenAI, Hugging Face, or local Ollama models. You can also override the model per session from the top bar selector.
            </p>
          </section>

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[16px] font-semibold text-[var(--text-primary)]">
              <FileText size={18} className="text-[var(--accent-text)]" />
              <h2>Document RAG & Data Tools</h2>
            </div>
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              Upload PDF, DOCX, TXT, MD, CSV, or JSON files up to 25 MB in Documents &amp; RAG or directly inside the chat composer. All PDF pages are extracted, segmented into 900-character chunks with 120-character overlap, embedded, and queried with page-cited hybrid retrieval. Use the Data Analyzer for exact CSV/JSON profiling and 1.5x IQR outlier cleaning.
            </p>
          </section>

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[16px] font-semibold text-[var(--text-primary)]">
              <Keyboard size={18} className="text-[var(--accent-text)]" />
              <h2>Keyboard Shortcuts</h2>
            </div>
            <ul className="space-y-2 text-[13.5px] text-[var(--text-secondary)]">
              <li className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <span>Open Global Search</span>
                <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11.5px] text-[var(--text-primary)]">
                  Ctrl + K
                </kbd>
              </li>
              <li className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <span>Send chat message</span>
                <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11.5px] text-[var(--text-primary)]">
                  Enter
                </kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>Insert newline in chat</span>
                <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11.5px] text-[var(--text-primary)]">
                  Shift + Enter
                </kbd>
              </li>
            </ul>
          </section>
        </div>

        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-[16px] font-semibold text-[var(--text-primary)]">
            <Terminal size={18} className="text-[var(--accent-text)]" />
            <h2>Core API Endpoints</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-subtle)]">
                  <th className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">Endpoint</th>
                  <th className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                <tr>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--accent-text)]">POST /api/v1/auth/login</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">Authenticate with email and password and issue JWT cookie</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--accent-text)]">POST /api/v1/conversations/:id/messages/stream</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">Stream token responses via Server-Sent Events with optional Web/RAG flags</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--accent-text)]">GET /api/v1/ai/status &amp; /api/v1/ai/models</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">Inspect active cloud/Ollama connectivity and available models</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--accent-text)]">POST /api/v1/documents/upload</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">Ingest and chunk documents for RAG Q&A and executive summaries</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--accent-text)]">POST /api/v1/tools/*</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">Code Assistant, Data Analyzer, OCR, Image Analyzer, Resume, Interview, Email, YouTube</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
