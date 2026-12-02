import {
  Code2,
  ImageIcon,
  Sparkles,
  ScanText,
  BarChart3,
  UserSearch,
  Mic2,
  Youtube,
  Mail,
  NotebookPen,
  Library,
  FileText,
  AudioLines,
  ArrowUpRight,
  Boxes,
  Brain,
} from 'lucide-react'

interface AIWorkshopViewProps {
  dark?: boolean
  onNavigateTool: (toolId: string) => void
}

interface ToolDef {
  id: string
  title: string
  description: string
  category: 'Engineering & Data' | 'Documents & Knowledge' | 'Career & Communication' | 'Multimodal & Voice'
  icon: typeof Code2
  tag: string
}

const TOOLS: ToolDef[] = [
  {
    id: 'rag',
    title: 'Documents & RAG',
    description: 'Upload PDFs, DOCX, TXT, MD, or CSV files for automated chunking, grounded Q&A, and executive summaries.',
    category: 'Documents & Knowledge',
    icon: FileText,
    tag: 'Document RAG',
  },
  {
    id: 'code',
    title: 'Code Assistant',
    description: 'Explain, refactor, debug Python AST, optimize complexity, or generate unit tests across major languages.',
    category: 'Engineering & Data',
    icon: Code2,
    tag: 'Developer',
  },
  {
    id: 'data',
    title: 'Data Analyzer',
    description: 'Inspect CSV and JSON datasets with deterministic statistics, 1.5x IQR outlier detection, cleaning, and export.',
    category: 'Engineering & Data',
    icon: BarChart3,
    tag: 'Data Science',
  },
  {
    id: 'image',
    title: 'Image Analyzer',
    description: 'Inspect UI screenshots, diagrams, and charts for structure and visible elements using vision models.',
    category: 'Multimodal & Voice',
    icon: ImageIcon,
    tag: 'Vision',
  },
  {
    id: 'image-gen',
    title: 'Image Generation',
    description: 'Generate application visuals and high-resolution concepts with selectable aspect ratios and history.',
    category: 'Multimodal & Voice',
    icon: Sparkles,
    tag: 'Generative',
  },
  {
    id: 'ocr',
    title: 'OCR Engine',
    description: 'Extract raw text from multi-page PDFs and image scans with page counts and clipboard copy.',
    category: 'Documents & Knowledge',
    icon: ScanText,
    tag: 'Extraction',
  },
  {
    id: 'voice',
    title: 'Voice Assistant',
    description: 'Conversational speech recognition and spoken responses with real-time interruption support.',
    category: 'Multimodal & Voice',
    icon: AudioLines,
    tag: 'Audio',
  },
  {
    id: 'youtube',
    title: 'YouTube Summarizer',
    description: 'Fetch captions and generate structured highlights and chapter breakdowns from video links.',
    category: 'Documents & Knowledge',
    icon: Youtube,
    tag: 'Video',
  },
  {
    id: 'resume',
    title: 'Resume Analyzer',
    description: 'Upload PDF, DOCX, or TXT resumes for 29-section ATS scoring, skill detection, and keyword feedback.',
    category: 'Career & Communication',
    icon: UserSearch,
    tag: 'ATS Audit',
  },
  {
    id: 'interview',
    title: 'Interview Coach',
    description: 'Step-by-step mock technical and leadership interviews with rubric scoring and model reference answers.',
    category: 'Career & Communication',
    icon: Mic2,
    tag: 'Coaching',
  },
  {
    id: 'email',
    title: 'Email Generator',
    description: 'Draft tailored professional emails, outreach messages, and status updates with configurable tone.',
    category: 'Career & Communication',
    icon: Mail,
    tag: 'Writing',
  },
  {
    id: 'notes',
    title: 'Notes',
    description: 'Capture persistent Markdown notes, architectural decisions, and categorized research insights.',
    category: 'Documents & Knowledge',
    icon: NotebookPen,
    tag: 'Knowledge',
  },
  {
    id: 'prompts',
    title: 'Prompt Library',
    description: 'Browse curated templates across 7 categories, save custom prompts, and launch directly into chat.',
    category: 'Engineering & Data',
    icon: Library,
    tag: 'Templates',
  },
  {
    id: 'memory',
    title: 'Memory',
    description: 'Manage explicit key-value facts and preferences recalled across your AI chat sessions.',
    category: 'Documents & Knowledge',
    icon: Brain,
    tag: 'Context',
  },
]

const CATEGORIES = [
  'Engineering & Data',
  'Documents & Knowledge',
  'Career & Communication',
  'Multimodal & Voice',
] as const

export default function AIWorkshopView({ onNavigateTool }: AIWorkshopViewProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-app)] px-5 py-7 sm:px-8 lg:px-10 space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <Boxes size={20} />
          </div>
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
              AI Tools Suite
            </h1>
            <p className="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">
              Launch any specialized tool directly from here or from the AI Tools section in the left sidebar.
            </p>
          </div>
        </div>
      </div>

      {CATEGORIES.map((cat) => {
        const catTools = TOOLS.filter((t) => t.category === cat)
        return (
          <div key={cat} className="space-y-4">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {cat}
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {catTools.map((tool) => {
                const Icon = tool.icon
                return (
                  <button
                    type="button"
                    key={tool.id}
                    onClick={() => onNavigateTool(tool.id)}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-[var(--shadow-sm)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                  >
                    <div>
                      <div className="mb-3.5 flex items-center justify-between">
                        <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-text)]">
                          {tool.tag}
                        </span>
                        <ArrowUpRight
                          size={15}
                          className="text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors"
                        />
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--accent-text)]">
                          <Icon size={17} />
                        </div>
                        <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                          {tool.title}
                        </h3>
                      </div>

                      <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {tool.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[12px] font-semibold text-[var(--accent-text)]">
                      <span>Open tool</span>
                      <span className="transition-transform group-hover:translate-x-0.5">-&gt;</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
