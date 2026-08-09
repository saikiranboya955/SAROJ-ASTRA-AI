import {
  FileText,
  FileSpreadsheet,
  FileType,
  Plus,
  Upload,
  UserSearch,
  Mic2,
  Code2,
  Youtube,
} from 'lucide-react'

const STATUS = [
  { label: 'Ollama', state: 'Running', color: '#22C55E' },
  { label: 'Internet', state: 'Connected', color: '#3B82F6' },
  { label: 'Vector DB', state: 'Ready', color: '#F59E0B' },
  { label: 'Database', state: 'Connected', color: '#22C55E' },
]

const OVERVIEW = [
  { label: 'Messages', value: '28', delta: '+12%' },
  { label: 'Documents', value: '5', delta: '+3' },
  { label: 'Tokens Used', value: '4,250', delta: '+18%' },
  { label: 'Time Saved', value: '2.4 hrs', delta: '+25%' },
]

const DOCUMENTS = [
  { name: 'AI_Research_Paper.pdf', meta: 'PDF · 2.4 MB · 10 mins ago', icon: FileText, color: '#F87171' },
  { name: 'Resume_SaiKiran.pdf', meta: 'PDF · 1.1 MB · 2 hours ago', icon: FileText, color: '#F87171' },
  { name: 'Data_Analysis.csv', meta: 'CSV · 45 KB · 5 hours ago', icon: FileSpreadsheet, color: '#34D399' },
  { name: 'ML_Notes.docx', meta: 'DOCX · 320 KB · Yesterday', icon: FileType, color: '#60A5FA' },
]

const QUICK_ACTIONS = [
  { label: 'New Chat', icon: Plus, color: '#8B5CF6' },
  { label: 'Upload Document', icon: Upload, color: '#22C55E' },
  { label: 'Resume Analyzer', icon: UserSearch, color: '#3B82F6' },
  { label: 'Interview Coach', icon: Mic2, color: '#F59E0B' },
  { label: 'Code Assistant', icon: Code2, color: '#22D3EE' },
  { label: 'YouTube Summarizer', icon: Youtube, color: '#EF4444' },
]

export default function RightPanel() {
  return (
    <aside className="hidden xl:flex w-[300px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-white/8 bg-[#0f0f13] p-4">
      <div className="liquid-glass rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <p className="text-[12.5px] font-semibold text-white/85">AI Status</p>
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          All Systems Operational
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {STATUS.map((s) => (
            <div key={s.label} className="rounded-xl bg-white/[0.03] p-2.5">
              <p className="text-[11px] text-white/45">{s.label}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: s.color }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.state}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="liquid-glass rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[12.5px] font-semibold text-white/85">Today's Overview</p>
          <button className="text-[11px] text-[#A78BFA] hover:text-[#C4B5FD]">View all</button>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {OVERVIEW.map((o) => (
            <div key={o.label} className="rounded-xl bg-white/[0.03] p-2.5">
              <p className="text-[11px] text-white/45">{o.label}</p>
              <p className="mt-0.5 text-[15px] font-semibold text-white/90">{o.value}</p>
              <p className="text-[10px] text-emerald-400">{o.delta}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="liquid-glass rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[12.5px] font-semibold text-white/85">Recent Documents</p>
          <button className="text-[11px] text-[#A78BFA] hover:text-[#C4B5FD]">View all</button>
        </div>
        <div className="space-y-2">
          {DOCUMENTS.map((d) => (
            <div key={d.name} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-white/5">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${d.color}22`, color: d.color }}
              >
                <d.icon size={14} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-white/80">{d.name}</p>
                <p className="truncate text-[10.5px] text-white/35">{d.meta}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="liquid-glass rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[12.5px] font-semibold text-white/85">Quick Actions</p>
          <button className="text-[11px] text-white/35 hover:text-white/60">Customize</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.label}
              className="flex items-center gap-1.5 rounded-lg bg-white/[0.03] px-2.5 py-2 text-left text-[11px] font-medium text-white/70 hover:bg-white/[0.07] hover:text-white"
            >
              <a.icon size={13} style={{ color: a.color }} />
              <span className="truncate">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
