import type { ReactNode } from 'react'
import {
  LayoutDashboard,
  MessageSquare,
  Boxes,
  FileText,
  UserSearch,
  Mic2,
  Code2,
  Image as ImageIcon,
  ScanText,
  Youtube,
  BarChart3,
  NotebookPen,
  Mail,
  AudioLines,
  Brain,
  FolderKanban,
  Library,
  History,
  Sparkles,
} from 'lucide-react'
import LogoMark from '../LogoMark'

export type WorkspaceView =
  | 'dashboard'
  | 'chat'
  | 'ai-workspace'
  | (string & {})

const NAVIGATION: { id: WorkspaceView; label: string; icon: typeof LayoutDashboard; badge?: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
  { id: 'ai-workspace', label: 'AI Workspace', icon: Boxes, badge: 'New' },
]

const AI_TOOLS: { id: string; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'rag', label: 'RAG (Documents)', icon: FileText },
  { id: 'resume', label: 'Resume Analyzer', icon: UserSearch },
  { id: 'interview', label: 'Interview Coach', icon: Mic2 },
  { id: 'code', label: 'Code Assistant', icon: Code2 },
  { id: 'image', label: 'Image Analyzer', icon: ImageIcon },
  { id: 'ocr', label: 'OCR', icon: ScanText },
  { id: 'youtube', label: 'YouTube Summarizer', icon: Youtube },
  { id: 'data', label: 'Data Analyzer', icon: BarChart3 },
  { id: 'notes', label: 'Notes & Flashcards', icon: NotebookPen },
  { id: 'email', label: 'Email Generator', icon: Mail },
  { id: 'voice', label: 'Voice Assistant', icon: AudioLines },
]

const KNOWLEDGE: { id: string; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'memory', label: 'Memory', icon: Brain },
  { id: 'projects', label: 'Project Spaces', icon: FolderKanban },
  { id: 'prompts', label: 'Prompt Library', icon: Library },
  { id: 'history', label: 'History', icon: History },
]

export default function WorkspaceSidebar({
  active,
  onNavigate,
  tokensUsed = 4250,
  tokensLimit = 10000,
}: {
  active: string
  onNavigate: (id: string) => void
  tokensUsed?: number
  tokensLimit?: number
}) {
  const pct = Math.min(100, Math.round((tokensUsed / tokensLimit) * 100))

  return (
    <aside className="hidden lg:flex w-[264px] shrink-0 flex-col border-r border-white/8 bg-[#0f0f13]">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <LogoMark size={30} />
        <div className="leading-tight">
          <p className="text-[14.5px] font-semibold tracking-tight">
            SarojAstra <span className="text-[#8B7CF6]">AI</span>
          </p>
          <p className="text-[10.5px] text-white/40">Your Intelligent Productivity Partner</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <SidebarSection>
          {NAVIGATION.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              badge={item.badge}
              active={active === item.id}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </SidebarSection>

        <SidebarHeading>AI Tools</SidebarHeading>
        <SidebarSection>
          {AI_TOOLS.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={active === item.id}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </SidebarSection>

        <SidebarHeading>Knowledge &amp; Memory</SidebarHeading>
        <SidebarSection>
          {KNOWLEDGE.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={active === item.id}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </SidebarSection>
      </div>

      <div className="border-t border-white/8 px-4 py-4">
        <div className="liquid-glass rounded-xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-white/80">
              <Sparkles size={13} className="text-[#8B7CF6]" />
              Free Plan
            </span>
            <button className="text-[11px] font-semibold text-[#A78BFA] hover:text-[#C4B5FD]">
              Upgrade
            </button>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5B8DEF] to-[#8B5CF6]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10.5px] text-white/35">
            {tokensUsed.toLocaleString()} / {tokensLimit.toLocaleString()} tokens used
          </p>
        </div>
      </div>
    </aside>
  )
}

function SidebarHeading({ children }: { children: string }) {
  return (
    <p className="mt-5 mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-wider text-white/30">
      {children}
    </p>
  )
}

function SidebarSection({ children }: { children: ReactNode }) {
  return <div className="space-y-0.5">{children}</div>
}

function SidebarItem({
  icon: Icon,
  label,
  active,
  badge,
  onClick,
}: {
  icon: typeof LayoutDashboard
  label: string
  active?: boolean
  badge?: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
        active
          ? 'bg-gradient-to-r from-[#5B8DEF]/20 to-[#8B5CF6]/20 text-white'
          : 'text-white/55 hover:bg-white/5 hover:text-white/85'
      }`}
    >
      <Icon size={15} className={active ? 'text-[#A78BFA]' : 'text-white/40 group-hover:text-white/60'} />
      <span className="flex-1 truncate">{label}</span>
      {badge && (
        <span className="rounded-full bg-[#8B5CF6]/25 px-1.5 py-0.5 text-[9px] font-semibold text-[#C4B5FD]">
          {badge}
        </span>
      )}
    </button>
  )
}
