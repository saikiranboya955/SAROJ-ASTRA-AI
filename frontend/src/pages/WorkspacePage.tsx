import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import WorkspaceSidebar from '../components/workspace/WorkspaceSidebar'
import WorkspaceTopBar from '../components/workspace/WorkspaceTopBar'
import ChatPanel from '../components/workspace/ChatPanel'
import RightPanel from '../components/workspace/RightPanel'

// This is the ONE main post-login interface. Every view selected in the
// sidebar renders inside this same shell (sidebar + top bar stay put) —
// today only "AI Chat" has a full implementation; the rest are placeholders
// so the navigation structure is already wired for future pages.
export default function WorkspacePage() {
  const { isAuthenticated } = useAuth()
  const [active, setActive] = useState('chat')
  const [dark, setDark] = useState(true)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className={`flex h-screen w-full overflow-hidden ${dark ? 'bg-[#0c0c0e] text-white' : 'bg-[#f5f4f8] text-[#0c0c0c]'}`}>
      <WorkspaceSidebar active={active} onNavigate={setActive} />

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceTopBar dark={dark} onToggleTheme={() => setDark((v) => !v)} />

        <div className="flex min-h-0 flex-1">
          {active === 'chat' || active === 'dashboard' || active === 'ai-workspace' ? (
            <ChatPanel />
          ) : (
            <ComingSoon label={active} />
          )}
          <RightPanel />
        </div>
      </div>
    </div>
  )
}

function ComingSoon({ label }: { label: string }) {
  const pretty = label
    .split('-')
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(' ')

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
      <p className="text-[15px] font-medium text-white/70">{pretty}</p>
      <p className="max-w-xs text-[12.5px] text-white/35">
        This tool is on the roadmap — the navigation is wired up and ready for it.
      </p>
    </div>
  )
}
