import { motion } from 'motion/react'
import {
  Sparkles,
  MessageSquare,
  FolderKanban,
  FileText,
  BrainCircuit,
  Wrench,
  History,
  Code2,
  ScanLine,
  Mic,
  Search,
  Plus,
  Share2,
  Save,
  MoreHorizontal,
  Paperclip,
  FileCheck2,
} from 'lucide-react'
import OnlineOfflineCard from './OnlineOfflineCard'

const NAV_ITEMS = [
  { label: 'Chat', icon: MessageSquare, active: true },
  { label: 'Projects', icon: FolderKanban },
  { label: 'Documents', icon: FileText },
  { label: 'Memory', icon: BrainCircuit },
  { label: 'AI Tools', icon: Wrench },
  { label: 'History', icon: History },
]

const AI_TOOLS = [
  { label: 'Code Assistant', icon: Code2 },
  { label: 'Resume Analyzer', icon: FileCheck2 },
  { label: 'Interview Coach', icon: MessageSquare },
  { label: 'Data Analytics', icon: BrainCircuit },
  { label: 'OCR', icon: ScanLine },
  { label: 'Voice AI', icon: Mic },
]

const CONVERSATIONS = [
  { title: 'AI Research', preview: 'Summarize this paper...' },
  { title: 'Final Year Project', preview: 'Explain the architecture...' },
  { title: 'Placement Preparation', preview: 'Start mock interview...' },
  { title: 'Python Learning', preview: 'Explain decorators...' },
  { title: 'Resume Review', preview: 'Improve my ATS score...' },
  { title: 'Data Analysis', preview: 'Analyze this CSV...' },
]

const METADATA = [
  { label: 'Model', value: 'Qwen' },
  { label: 'Knowledge', value: 'RAG + Local' },
  { label: 'Documents', value: '1' },
  { label: 'Internet', value: 'Available' },
  { label: 'Response', value: '1.8s' },
]

export default function WorkspaceMockup() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0e1014]/90 backdrop-blur-2xl max-w-6xl mx-auto"
    >
      {/* Title bar */}
      <div className="flex items-center px-4 py-3 border-b border-white/5 bg-white/[0.015]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex-1 text-center text-[11.5px] text-white/40 font-medium">
          SarojAstra AI — Workspace
        </div>
        <div className="w-14" />
      </div>

      <div className="grid grid-cols-12 min-h-[560px]">
        {/* Sidebar */}
        <div className="col-span-12 md:col-span-3 border-r border-white/5 bg-black/30 p-4 flex flex-col">
          <button className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 transition-colors py-2 text-[12.5px] font-medium mb-5">
            <Sparkles size={13} />
            New Chat
          </button>

          <nav className="space-y-0.5 text-[12.5px]">
            {NAV_ITEMS.map(({ label, icon: Icon, active }) => (
              <div
                key={label}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 cursor-default ${
                  active ? 'bg-white/8 text-white' : 'text-white/45 hover:text-white/70'
                }`}
              >
                <Icon size={13} />
                {label}
              </div>
            ))}
          </nav>

          <p className="mt-6 mb-2 px-2.5 text-[10.5px] tracking-[0.14em] uppercase text-white/25">
            AI Tools
          </p>
          <nav className="space-y-0.5 text-[12.5px]">
            {AI_TOOLS.map(({ label, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-white/40 hover:text-white/70 cursor-default"
              >
                <Icon size={13} />
                {label}
              </div>
            ))}
          </nav>

          <div className="mt-auto pt-5">
            <OnlineOfflineCard />
          </div>
        </div>

        {/* Conversation list */}
        <div className="hidden md:flex md:col-span-3 border-r border-white/5 flex-col p-4">
          <div className="liquid-glass rounded-lg flex items-center gap-2 px-3 py-2 mb-4 text-[12px] text-white/40">
            <Search size={13} />
            Search conversations
          </div>
          <div className="space-y-1">
            {CONVERSATIONS.map((c, i) => (
              <div
                key={c.title}
                className={`rounded-lg px-3 py-2.5 cursor-default ${
                  i === 0 ? 'bg-white/8' : 'hover:bg-white/[0.04]'
                }`}
              >
                <p className="text-[12.5px] font-medium text-white/85">{c.title}</p>
                <p className="text-[11.5px] text-white/35 truncate">{c.preview}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Chat reader */}
        <div className="col-span-12 md:col-span-6 flex flex-col">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/5">
            <div>
              <p className="text-[13px] font-medium">SarojAstra AI</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex rounded-full h-1.5 w-1.5 bg-[#00d2ff]" />
                <span className="text-[11px] text-white/40">Online Intelligence</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/40">
              <Plus size={14} className="hover:text-white/80 cursor-default" />
              <Share2 size={14} className="hover:text-white/80 cursor-default" />
              <Save size={14} className="hover:text-white/80 cursor-default" />
              <MoreHorizontal size={14} className="hover:text-white/80 cursor-default" />
            </div>
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-hidden">
            {/* User message */}
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-white/10 px-4 py-3 text-[12.5px] leading-relaxed">
                Explain this research paper and identify the important concepts.
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-white/45">
                  <Paperclip size={11} />
                  research-paper.pdf
                </div>
              </div>
            </div>

            {/* AI response */}
            <div className="liquid-glass rounded-2xl rounded-tl-sm px-4 py-3.5 max-w-[92%]">
              <p className="text-[11.5px] font-medium text-[#a4f4fd] mb-1.5">Analysis by SarojAstra</p>
              <p className="text-[12.5px] leading-relaxed text-white/70">
                I've analyzed the document and identified the key concepts, architecture, and
                important technical ideas.
              </p>

              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-5 gap-2.5 border-t border-white/5 pt-3">
                {METADATA.map((m) => (
                  <div key={m.label}>
                    <p className="text-[9.5px] uppercase tracking-wide text-white/25">{m.label}</p>
                    <p className="text-[11.5px] text-white/70 mt-0.5">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
