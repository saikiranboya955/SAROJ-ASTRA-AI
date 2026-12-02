import { Plus, Upload, UserSearch, Mic2, Code2, Youtube } from 'lucide-react'
import type { AIStatus } from '../../lib/api'

const QUICK_ACTIONS = [
  { label: 'New Chat', icon: Plus, color: '#8B5CF6' },
  { label: 'Upload Document', icon: Upload, color: '#22C55E' },
  { label: 'Resume Analyzer', icon: UserSearch, color: '#3B82F6' },
  { label: 'Interview Coach', icon: Mic2, color: '#F59E0B' },
  { label: 'Code Assistant', icon: Code2, color: '#22D3EE' },
  { label: 'YouTube Summarizer', icon: Youtube, color: '#EF4444' },
]

export default function RightPanel({
  dark = true,
  conversationCount = 0,
  messageCount = 0,
  aiStatus = null,
  onNavigate,
  onNewChat,
}: {
  dark?: boolean
  conversationCount?: number
  messageCount?: number
  aiStatus?: AIStatus | null
  onNavigate?: (id: string) => void
  onNewChat?: () => void
}) {
  const cardBg = dark ? 'liquid-glass' : 'bg-white border border-slate-200 shadow-sm'
  const itemBg = dark ? 'bg-white/[0.03]' : 'bg-slate-100/70 border border-slate-200/60'

  const isConnected = aiStatus?.connected ?? false
  const activeEngine = aiStatus?.active_engine === 'cloud' ? 'Cloud AI' : 'Ollama Local'
  const activeProvider = aiStatus?.active_provider ? aiStatus.active_provider.toUpperCase() : 'Ollama'
  const isOnline = aiStatus?.internet_connected ?? true
  const isCloudConnected = aiStatus?.cloud_connected ?? false
  const isCloudConfigured = aiStatus?.cloud_configured ?? false
  const isOllamaConnected = aiStatus?.ollama_connected ?? false

  const statusTitle = isConnected
    ? `${activeEngine} (${activeProvider}) • ${aiStatus?.model || 'Ready'}`
    : !isCloudConfigured
      ? 'Cloud AI Not Configured (Ollama Offline)'
      : 'AI Engine Offline'

  const statusColor = isConnected ? '#22C55E' : '#F59E0B'

  const handleQuickAction = (label: string) => {
    if (label === 'New Chat') {
      onNewChat?.()
      onNavigate?.('chat')
    } else if (label === 'Upload Document') {
      onNavigate?.('rag')
    } else if (label === 'Resume Analyzer') {
      onNavigate?.('resume')
    } else if (label === 'Interview Coach') {
      onNavigate?.('interview')
    } else if (label === 'Code Assistant') {
      onNavigate?.('code')
    } else if (label === 'YouTube Summarizer') {
      onNavigate?.('youtube')
    }
  }

  return (
    <aside
      className={`hidden xl:flex w-[300px] shrink-0 flex-col gap-4 overflow-y-auto border-l p-4 transition-colors ${
        dark ? 'border-white/8 bg-[#0f0f13] text-white' : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      <div className={`rounded-2xl p-4 ${cardBg}`}>
        <p className={`text-[12.5px] font-semibold ${dark ? 'text-white/85' : 'text-slate-900'}`}>Hybrid AI Status</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium" style={{ color: statusColor }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColor }} />
          {statusTitle}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <StatusItem
            dark={dark}
            label="Internet"
            state={isOnline ? 'Connected' : 'Offline'}
            color={isOnline ? '#22C55E' : '#F59E0B'}
            itemBg={itemBg}
          />
          <StatusItem
            dark={dark}
            label="Cloud AI"
            state={isCloudConnected ? `Connected (${activeProvider})` : isCloudConfigured ? 'Unavailable' : 'Unconfigured'}
            color={isCloudConnected ? '#22C55E' : '#94A3B8'}
            itemBg={itemBg}
          />
          <StatusItem
            dark={dark}
            label="Ollama"
            state={isOllamaConnected ? 'Available' : 'Unavailable'}
            color={isOllamaConnected ? '#22C55E' : '#F59E0B'}
            itemBg={itemBg}
          />
          <StatusItem
            dark={dark}
            label="Provider"
            state={activeProvider}
            color="#A855F7"
            itemBg={itemBg}
          />
        </div>
      </div>

      <div className={`rounded-2xl p-4 ${cardBg}`}>
        <p className={`mb-3 text-[12.5px] font-semibold ${dark ? 'text-white/85' : 'text-slate-900'}`}>Today's Overview</p>
        <div className="grid grid-cols-2 gap-2.5">
          <OverviewItem dark={dark} label="Conversations" value={String(conversationCount)} itemBg={itemBg} />
          <OverviewItem dark={dark} label="Messages" value={String(messageCount)} itemBg={itemBg} />
          <OverviewItem dark={dark} label="Documents" value="Active" itemBg={itemBg} />
          <OverviewItem dark={dark} label="AI Engine" value={isConnected ? 'Ready' : 'Offline'} itemBg={itemBg} />
        </div>
      </div>

      <div className={`rounded-2xl p-4 ${cardBg}`}>
        <p className={`mb-3 text-[12.5px] font-semibold ${dark ? 'text-white/85' : 'text-slate-900'}`}>Recent Documents</p>
        <p className={`rounded-xl px-3 py-3 text-center text-[11.5px] ${dark ? 'bg-white/[0.03] text-white/45' : 'bg-slate-100 text-slate-600'}`}>
          Indexed & Grounded in RAG Document View
        </p>
      </div>

      <div className={`rounded-2xl p-4 ${cardBg}`}>
        <p className={`mb-3 text-[12.5px] font-semibold ${dark ? 'text-white/85' : 'text-slate-900'}`}>Quick Actions</p>
        <div className="grid grid-cols-2 gap-2">
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.label}
              onClick={() => handleQuickAction(a.label)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                dark
                  ? 'bg-white/[0.03] text-white/70 hover:bg-white/[0.07] hover:text-white'
                  : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
              }`}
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

function StatusItem({ dark = true, label, state, color, itemBg }: { dark?: boolean; label: string; state: string; color: string; itemBg: string }) {
  return (
    <div className={`rounded-xl p-2.5 ${itemBg}`}>
      <p className={`text-[11px] ${dark ? 'text-white/45' : 'text-slate-500'}`}>{label}</p>
      <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color }}>
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
        {state}
      </p>
    </div>
  )
}

function OverviewItem({ dark = true, label, value, itemBg }: { dark?: boolean; label: string; value: string; itemBg: string }) {
  return (
    <div className={`rounded-xl p-2.5 ${itemBg}`}>
      <p className={`text-[11px] ${dark ? 'text-white/45' : 'text-slate-500'}`}>{label}</p>
      <p className={`mt-0.5 text-[15px] font-semibold ${dark ? 'text-white/90' : 'text-slate-900'}`}>{value}</p>
    </div>
  )
}
