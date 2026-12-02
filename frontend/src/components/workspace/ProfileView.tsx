import { useAuth } from '../../lib/auth'
import { User, Mail, ShieldCheck, KeyRound, Calendar, Sparkles, Layers, Cpu, Globe, Brain } from 'lucide-react'

export default function ProfileView({ dark: _dark }: { dark?: boolean }) {
  const { user } = useAuth()

  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Recently'

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--bg-app)] px-5 py-8 sm:px-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text-primary)]">
            User Profile
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            View your SarojAstra AI account information, workspace access, and session details.
          </p>
        </div>

        {/* Profile Card */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[var(--accent)] text-[22px] font-bold text-white">
              {(user?.name || 'S A')
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[20px] font-semibold text-[var(--text-primary)]">{user?.name || 'User'}</h2>
                <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-text)]">
                  Active Account
                </span>
              </div>
              <p className="text-[13.5px] text-[var(--text-secondary)]">{user?.email}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-2">
            <InfoItem icon={User} label="Full Name" value={user?.name || 'User'} />
            <InfoItem icon={Mail} label="Email Address" value={user?.email || 'Not provided'} />
            <InfoItem
              icon={ShieldCheck}
              label="Authentication Method"
              value={user?.provider ? user.provider.toUpperCase() : 'EMAIL / JWT'}
            />
            <InfoItem icon={Calendar} label="Member Since" value={joinedDate} />
          </div>
        </div>

        {/* Workspace Access Card */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-[var(--accent-text)]" />
              <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">Workspace Capabilities</h3>
            </div>
            <span className="text-[12px] font-semibold text-[var(--status-success)]">Active</span>
          </div>

          <p className="mt-2 text-[13.5px] text-[var(--text-secondary)]">
            Your workspace includes hybrid local/cloud chat, document RAG, web search, persistent memory, and all specialized AI tools.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <FeatureBadge icon={Cpu} label="Local LLMs" />
            <FeatureBadge icon={Layers} label="Vector RAG" />
            <FeatureBadge icon={Globe} label="Web Search" />
            <FeatureBadge icon={Brain} label="Memory Engine" />
          </div>
        </div>

        {/* Security & Session Info */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-[var(--accent-text)]" />
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">Security & Session Info</h3>
          </div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            Your browser session is secured using HTTP-only JWT cookies (
            <code className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11.5px] text-[var(--text-primary)]">
              sarojastra_access_token
            </code>
            ) with SameSite protection.
          </p>
        </div>
      </div>
    </div>
  )
}

function InfoItem({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--accent-text)]">
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-[11.5px] font-medium text-[var(--text-muted)]">{label}</p>
        <p className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">{value}</p>
      </div>
    </div>
  )
}

function FeatureBadge({ icon: Icon, label }: { icon: typeof Cpu; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2.5 text-[12.5px] font-medium text-[var(--text-primary)]">
      <Icon size={14} className="shrink-0 text-[var(--accent-text)]" />
      <span className="truncate">{label}</span>
    </div>
  )
}
