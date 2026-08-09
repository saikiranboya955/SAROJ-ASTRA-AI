import { useState } from 'react'
import {
  Sparkles,
  Globe,
  Layers,
  Brain,
  MoreHorizontal,
  Plus,
  Upload,
  Wrench,
  Mic,
  ArrowUp,
  ChevronDown,
} from 'lucide-react'
import LogoMark from '../LogoMark'

type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: 'm1',
    role: 'user',
    content: 'Explain transformer architecture in simple terms with diagram.',
    time: '10:45 PM',
  },
  {
    id: 'm2',
    role: 'assistant',
    content:
      "Sure — a Transformer is the deep learning architecture behind most modern language models. Instead of reading text one word at a time like older RNNs, it uses self-attention to weigh how every word in a sentence relates to every other word at once. That's what lets it capture long-range context so well, whether it's translating a sentence or generating one.",
    time: '10:45 PM',
  },
]

const CAPABILITIES = [
  { id: 'auto', label: 'Auto (Smart Mode)', icon: Sparkles, active: true },
  { id: 'web', label: 'Web Search', icon: Globe, active: true },
  { id: 'rag', label: 'RAG', icon: Layers, active: false },
  { id: 'memory', label: 'Memory', icon: Brain, active: false },
]

export default function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
  const [draft, setDraft] = useState('')
  const [active, setActive] = useState<Record<string, boolean>>({
    auto: true,
    web: true,
    rag: false,
    memory: false,
  })

  const send = () => {
    const text = draft.trim()
    if (!text) return
    const now = new Date()
    const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'user', content: text, time }])
    setDraft('')

    // UI-only placeholder reply — wire this up to the real model endpoint later.
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content:
            "This is a UI preview response. Connect this panel to your local model or API endpoint to get real answers here.",
          time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        },
      ])
    }, 500)
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="border-b border-white/8 px-6 py-4">
        <h1 className="text-[18px] font-semibold tracking-tight">AI Chat</h1>
        <p className="text-[12.5px] text-white/40">
          Intelligent conversations with memory, web search, and more
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {CAPABILITIES.map((c) => {
            const isActive = active[c.id]
            return (
              <button
                key={c.id}
                onClick={() => setActive((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  isActive
                    ? 'bg-gradient-to-r from-[#5B8DEF]/25 to-[#8B5CF6]/25 text-white'
                    : 'liquid-glass text-white/50 hover:text-white/80'
                }`}
              >
                <c.icon size={13} className={isActive ? 'text-[#A78BFA]' : 'text-white/40'} />
                {c.label}
                {c.id === 'auto' && <ChevronDown size={12} className="text-white/30" />}
              </button>
            )
          })}
          <button className="flex items-center justify-center rounded-full liquid-glass p-1.5 text-white/40 hover:text-white/70">
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
        {messages.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[72%]">
                <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-[#5B8DEF] to-[#8B5CF6] px-4 py-3 text-[13.5px] leading-relaxed text-white">
                  {m.content}
                </div>
                <p className="mt-1 text-right text-[10.5px] text-white/30">{m.time}</p>
              </div>
            </div>
          ) : (
            <div key={m.id} className="flex gap-3">
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full liquid-glass">
                <LogoMark size={18} />
              </span>
              <div className="max-w-[76%]">
                <div className="liquid-glass rounded-2xl rounded-tl-sm px-4 py-3 text-[13.5px] leading-relaxed text-white/85">
                  {m.content}
                </div>
                <p className="mt-1 text-[10.5px] text-white/30">{m.time}</p>
              </div>
            </div>
          ),
        )}
      </div>

      <div className="border-t border-white/8 px-6 py-4">
        <div className="liquid-glass rounded-2xl px-4 py-3">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder="Ask anything..."
            className="w-full bg-transparent text-[13.5px] text-white outline-none placeholder:text-white/30"
          />
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <IconBtn icon={Plus} />
              <TextBtn icon={Upload} label="Upload" />
              <TextBtn icon={Globe} label="Web Search" />
              <TextBtn icon={Wrench} label="Tools" chevron />
            </div>
            <div className="flex items-center gap-2">
              <button className="flex h-9 w-9 items-center justify-center rounded-full liquid-glass text-white/60 hover:text-white">
                <Mic size={15} />
              </button>
              <button
                onClick={send}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#5B8DEF] to-[#8B5CF6] text-white transition-opacity hover:opacity-90"
              >
                <ArrowUp size={16} />
              </button>
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[10.5px] text-white/25">
          Press Enter to send • Shift + Enter for new line
        </p>
      </div>
    </div>
  )
}

function IconBtn({ icon: Icon }: { icon: typeof Plus }) {
  return (
    <button className="flex h-8 w-8 items-center justify-center rounded-lg text-white/45 hover:bg-white/5 hover:text-white/80">
      <Icon size={15} />
    </button>
  )
}

function TextBtn({ icon: Icon, label, chevron }: { icon: typeof Plus; label: string; chevron?: boolean }) {
  return (
    <button className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] text-white/45 hover:bg-white/5 hover:text-white/80">
      <Icon size={14} />
      {label}
      {chevron && <ChevronDown size={12} className="text-white/30" />}
    </button>
  )
}
