import { Link } from 'react-router-dom'
import {
  MessageSquare,
  FileText,
  Globe,
  Code2,
  BarChart3,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../lib/auth'

const CORE_CAPABILITIES = [
  {
    id: 'chat',
    title: 'AI Chat',
    description: 'Stream responses across cloud and local models with persistent conversation history.',
    icon: MessageSquare,
    view: 'chat',
  },
  {
    id: 'rag',
    title: 'Documents & RAG',
    description: 'Upload full PDFs and documents for page-level indexing and cited answers.',
    icon: FileText,
    view: 'rag',
  },
  {
    id: 'web-search',
    title: 'Web Search',
    description: 'Retrieve live web results directly inside chat threads when current facts matter.',
    icon: Globe,
    view: 'chat',
  },
  {
    id: 'code',
    title: 'Code Assistant',
    description: 'Explain, refactor, debug, and generate tests across major programming languages.',
    icon: Code2,
    view: 'code',
  },
  {
    id: 'data',
    title: 'Data Analysis',
    description: 'Profile CSV and JSON datasets with statistics, outlier detection, and cleanup.',
    icon: BarChart3,
    view: 'data',
  },
  {
    id: 'image-gen',
    title: 'Image Generation',
    description: 'Generate high-resolution images from prompts with configurable aspect ratios.',
    icon: Sparkles,
    view: 'image-gen',
  },
] as const

export default function Capabilities() {
  const { isAuthenticated } = useAuth()

  return (
    <section id="features" className="scroll-mt-16 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] py-16 md:py-22">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6">
        <div className="max-w-[54ch]">
          <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[34px]">
            Key capabilities
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
            Essential workflows integrated in one consistent workspace.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_CAPABILITIES.map((cap) => {
            const Icon = cap.icon
            const target = isAuthenticated ? `/app?view=${cap.view}` : '/login'
            return (
              <Link
                key={cap.id}
                to={target}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 transition-colors hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                    <Icon size={18} />
                  </div>
                  <h3 className="mt-4 text-[16px] font-semibold text-[var(--text-primary)]">
                    {cap.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {cap.description}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent-text)]">
                  <span>Open {cap.title}</span>
                  <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
