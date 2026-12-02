import { useState } from 'react'
import { Cpu, Cloud, ShieldCheck } from 'lucide-react'

type RouteMode = 'auto' | 'cloud' | 'local'

const TASK_ROUTES = [
  { task: 'Coding & Refactoring', category: 'code / refactoring', cloud: 'Qwen 3.6 27B / Gemini Flash / GPT-4o', local: 'qwen2.5-coder:7b' },
  { task: 'Debugging & AST Audit', category: 'debugging', cloud: 'Qwen 3.6 27B / GPT-OSS 120B', local: 'qwen2.5-coder / codellama' },
  { task: 'Reasoning & Long Docs', category: 'reasoning / long_document', cloud: 'GPT-OSS 120B / Gemini Pro / DeepSeek R1', local: 'qwen2.5 / llama3.1' },
  { task: 'Vision & OCR', category: 'vision', cloud: 'Gemini 3.6 Flash / GPT-4o', local: 'llama3.2-vision / llava' },
  { task: 'Fast Chat & Web Summary', category: 'fast_chat / web_research', cloud: 'GPT-OSS 20B / Gemini Flash-Lite', local: 'phi3 / llama3.1' },
]

export default function ModelFlexibility() {
  const [mode, setMode] = useState<RouteMode>('auto')

  return (
    <section id="models" className="border-b border-[var(--border-subtle)] bg-[var(--bg-app)] py-16 md:py-24">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-6">
        <div className="max-w-[65ch]">
          <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
            Model flexibility across local and cloud inference
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
            Run entirely offline on your own machine with Ollama, or connect cloud API keys for Groq, Google Gemini, OpenRouter, OpenAI, and Hugging Face. The built-in Model Router selects an appropriate model per task or lets you pin a specific model from the top bar.
          </p>
        </div>

        {/* Mode selector */}
        <div className="mt-8 flex flex-wrap gap-2">
          {[
            { id: 'auto' as RouteMode, label: 'Auto Task Routing', icon: Cpu },
            { id: 'cloud' as RouteMode, label: 'Cloud Providers', icon: Cloud },
            { id: 'local' as RouteMode, label: 'Local Offline (Ollama)', icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon
            const active = mode === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>

        {/* Routing summary + task table */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-4 flex flex-col justify-between space-y-5">
            {mode === 'auto' && (
              <div className="space-y-3">
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Automatic intent classification
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  Every prompt is classified into 11 task categories including code, debugging, data analysis, long document, vision, and fast chat, then routed to the configured provider or local fallback.
                </p>
              </div>
            )}
            {mode === 'cloud' && (
              <div className="space-y-3">
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Multi-provider cloud support
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  Configure one or more providers via environment variables: Groq, Google Gemini, OpenRouter, OpenAI, Hugging Face, or any OpenAI-compatible custom endpoint.
                </p>
              </div>
            )}
            {mode === 'local' && (
              <div className="space-y-3">
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Air-gapped Ollama execution
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  When internet access is disabled or Ollama is selected, prompts, document chunks, and vision queries run locally via your Ollama server without external network calls.
                </p>
              </div>
            )}

            <div className="border-t border-[var(--border-subtle)] pt-4 text-[12px] font-mono text-[var(--text-muted)]">
              Endpoint: GET /api/v1/ai/models
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-8">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-subtle)]">
                    <th className="px-4 py-3 font-semibold text-[var(--text-primary)]">Task</th>
                    <th className="px-4 py-3 font-semibold text-[var(--text-primary)]">Router Category</th>
                    {mode !== 'local' && (
                      <th className="px-4 py-3 font-semibold text-[var(--text-primary)]">Cloud Candidates</th>
                    )}
                    {mode !== 'cloud' && (
                      <th className="px-4 py-3 font-semibold text-[var(--text-primary)]">Local Ollama</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {TASK_ROUTES.map((row) => (
                    <tr key={row.task} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                      <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{row.task}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-[var(--accent-text)]">{row.category}</td>
                      {mode !== 'local' && (
                        <td className="px-4 py-3 text-[var(--text-secondary)]">{row.cloud}</td>
                      )}
                      {mode !== 'cloud' && (
                        <td className="px-4 py-3 font-mono text-[12px] text-[var(--text-secondary)]">{row.local}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
