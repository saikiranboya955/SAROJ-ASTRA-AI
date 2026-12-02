import { Sun, Moon, Sliders, Keyboard, Database } from 'lucide-react'
import type { AIStatus } from '../../lib/api'

export default function SettingsView({
  dark = true,
  onToggleTheme,
  aiStatus,
}: {
  dark?: boolean
  onToggleTheme: () => void
  aiStatus?: AIStatus | null
}) {
  const cloudActive = aiStatus?.cloud_connected ?? false
  const ollamaActive = aiStatus?.ollama_connected ?? false

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--bg-app)] px-5 py-8 sm:px-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text-primary)]">
            Workspace Settings
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            Customize appearance, keyboard shortcuts, and inspect live backend engine status.
          </p>
        </div>

        {/* Theme Settings Card */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <Sliders size={18} className="text-[var(--accent-text)]" />
            <h2 className="text-[16.5px] font-semibold text-[var(--text-primary)]">Appearance & Theme</h2>
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Switch immediately between dark and light themes across the entire application.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                if (!dark) onToggleTheme()
              }}
              className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                dark
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[#0e1117] text-slate-200">
                  <Moon size={18} />
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">Dark Mode</p>
                  <p className="text-[12px] text-[var(--text-secondary)]">Low-glare obsidian workspace</p>
                </div>
              </div>
              {dark && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (dark) onToggleTheme()
              }}
              className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                !dark
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-white text-slate-800">
                  <Sun size={18} />
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">Light Mode</p>
                  <p className="text-[12px] text-[var(--text-secondary)]">High-contrast daylight surface</p>
                </div>
              </div>
              {!dark && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
            </button>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <Keyboard size={18} className="text-[var(--accent-text)]" />
            <h2 className="text-[16.5px] font-semibold text-[var(--text-primary)]">Keyboard Shortcuts</h2>
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Navigate and trigger workspace actions quickly.
          </p>

          <div className="mt-4 space-y-2.5">
            <ShortcutRow keys="Ctrl + K" description="Open global search modal" />
            <ShortcutRow keys="Enter" description="Send message in chat composer" />
            <ShortcutRow keys="Shift + Enter" description="Insert new line in chat composer" />
            <ShortcutRow keys="Esc" description="Close open menus and search modal" />
          </div>
        </div>

        {/* Engine Status */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-[var(--accent-text)]" />
            <h2 className="text-[16.5px] font-semibold text-[var(--text-primary)]">Engine & Storage Status</h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatusRow label="FastAPI Backend" status="Connected" active />
            <StatusRow label="JWT Session Service" status="Active (HTTP-only)" active />
            <StatusRow
              label="Cloud AI Providers"
              status={cloudActive ? `Connected (${aiStatus?.active_provider || 'cloud'})` : 'Not Connected'}
              active={cloudActive}
            />
            <StatusRow
              label="Ollama Local LLM"
              status={ollamaActive ? 'Connected' : 'Standby / Not Running'}
              active={ollamaActive}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function ShortcutRow({ keys, description }: { keys: string; description: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-2.5">
      <span className="text-[13px] text-[var(--text-primary)]">{description}</span>
      <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
        {keys}
      </kbd>
    </div>
  )
}

function StatusRow({ label, status, active }: { label: string; status: string; active: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
      <span className="text-[12.5px] font-medium text-[var(--text-primary)]">{label}</span>
      <span
        className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${
          active ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            active ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]'
          }`}
        />
        <span>{status}</span>
      </span>
    </div>
  )
}
