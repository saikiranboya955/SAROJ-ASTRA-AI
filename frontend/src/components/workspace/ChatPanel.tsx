import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Globe,
  Layers,
  Mic,
  MicOff,
  ArrowUp,
  Loader2,
  Paperclip,
  Square,
  Plus,
  Brain,
} from 'lucide-react'
import LogoMark from '../LogoMark'
import MarkdownRenderer from '../MarkdownRenderer'
import { api, ApiError, type Message } from '../../lib/api'

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  } catch {
    return ''
  }
}

function getSpeechRecognition(): any {
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null
}

function generateTitle(message: string): string {
  const cleaned = message.trim().replace(/\n+/g, ' ')
  if (cleaned.length <= 50) return cleaned
  const cut = cleaned.slice(0, 48)
  const lastSpace = cut.lastIndexOf(' ')
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut) + '...'
}

export default function ChatPanel({
  dark = false,
  conversationId,
  selectedModel = null,
  onConversationTitleUpdate,
  pendingPrompt,
  onPendingPromptConsumed,
  onCreateConversation,
}: {
  dark?: boolean
  conversationId: number | null
  selectedModel?: string | null
  onConversationTitleUpdate?: (id: number, title: string) => void
  pendingPrompt?: string | null
  onPendingPromptConsumed?: () => void
  onNavigateTool?: (toolId: string) => void
  onCreateConversation?: () => void
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [useWebSearch, setUseWebSearch] = useState(false)
  const [useRag, setUseRag] = useState(false)
  const [useMemory, setUseMemory] = useState(true)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [streamingText, setStreamingText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)
  const [isFirstMessage, setIsFirstMessage] = useState(true)

  const [sttSupported] = useState(() => !!getSpeechRecognition())
  const [sttListening, setSttListening] = useState(false)
  const [sttError, setSttError] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)

  const bottomRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    const h = Math.min(el.scrollHeight, 220)
    el.style.height = `${h}px`
    el.style.overflowY = el.scrollHeight > 220 ? 'auto' : 'hidden'
  }, [draft])

  useEffect(() => {
    if (!conversationId) {
      setMessages([])
      setIsFirstMessage(true)
      setStreamingText(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setAiNotice(null)
    setStreamingText(null)

    api
      .listMessages(conversationId)
      .then((response) => {
        if (!cancelled) {
          setMessages(response.messages)
          setIsFirstMessage(response.messages.length === 0)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load messages.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [conversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  useEffect(() => {
    if (pendingPrompt && conversationId) {
      setDraft(pendingPrompt)
      onPendingPromptConsumed?.()
      textareaRef.current?.focus()
    }
  }, [pendingPrompt, conversationId, onPendingPromptConsumed])

  const send = async () => {
    const text = draft.trim()
    if (!text || !conversationId || sending) return

    setSending(true)
    setError(null)
    setAiNotice(null)
    setDraft('')

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    const tempUserMsg: Message = {
      id: Date.now(),
      conversation_id: conversationId,
      role: 'user',
      content: text,
      metadata: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, tempUserMsg])
    setStreamingText('')

    if (isFirstMessage) {
      setIsFirstMessage(false)
      const title = generateTitle(text)
      api
        .updateConversation(conversationId, title)
        .then(() => {
          onConversationTitleUpdate?.(conversationId, title)
        })
        .catch(() => {})
    }

    let accumulated = ''

    await api.sendMessageStream(
      conversationId,
      text,
      {
        use_web_search: useWebSearch,
        use_rag: useRag,
        use_memory: useMemory,
        preferred_model: selectedModel || undefined,
      },
      (token) => {
        accumulated += token
        setStreamingText(accumulated)
      },
      (data) => {
        setStreamingText(null)
        if (accumulated) {
          const assistantMsg: Message = {
            id: data.message_id || Date.now() + 1,
            conversation_id: conversationId,
            role: 'assistant',
            content: accumulated,
            metadata: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== tempUserMsg.id),
            data.user_message || tempUserMsg,
            assistantMsg,
          ])
        }
        setSending(false)
      },
      (err) => {
        setStreamingText(null)
        setSending(false)
        setError(err.message || 'Something went wrong. Please try again.')
      }
    )
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await api.uploadDocument(file)
      setUseRag(true)
      setAiNotice(`"${file.name}" uploaded and indexed. Document RAG context enabled.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'File upload failed.')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleMicClick = useCallback(() => {
    if (!sttSupported) {
      setSttError('Speech recognition is not supported in this browser.')
      return
    }

    if (sttListening) {
      recognitionRef.current?.stop()
      setSttListening(false)
      return
    }

    setSttError(null)
    const SR = getSpeechRecognition()
    const recognition = new SR()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => setSttListening(true)

    recognition.onresult = (event: any) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript
      }
      setDraft((prev) => {
        const base = prev.trimEnd()
        return base ? base + ' ' + transcript : transcript
      })
    }

    recognition.onerror = (event: any) => {
      setSttListening(false)
      if (event.error === 'not-allowed') {
        setSttError('Microphone access denied. Please grant permission in your browser.')
      } else if (event.error !== 'aborted') {
        setSttError('Microphone error. Please try again.')
      }
    }

    recognition.onend = () => {
      setSttListening(false)
      recognitionRef.current = null
      setTimeout(() => textareaRef.current?.focus(), 50)
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [sttSupported, sttListening])

  useEffect(() => {
    return () => recognitionRef.current?.stop()
  }, [])

  if (!conversationId) {
    return (
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center bg-[var(--bg-app)] px-6 text-center">
        <LogoMark size={48} variant="logo" dark={dark} />
        <h2 className="mt-5 text-[18px] font-semibold text-[var(--text-primary)]">
          Start a conversation
        </h2>
        <p className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          Select a thread from Chat History or start a new conversation with AI Chat, Document RAG, and Web Search.
        </p>
        <button
          type="button"
          onClick={onCreateConversation}
          className="mt-6 flex items-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors"
        >
          <Plus size={15} />
          <span>New Chat</span>
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[var(--bg-app)]">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
        accept=".pdf,.docx,.txt,.md,.csv,.json"
      />

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[820px] px-4 py-6 sm:px-6">
          {loading && (
            <div className="flex items-center justify-center py-12 text-[var(--text-secondary)]">
              <Loader2 size={20} className="animate-spin text-[var(--accent-text)]" />
            </div>
          )}

          {!loading && messages.length === 0 && streamingText === null && (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <LogoMark size={46} variant="logo" dark={dark} />
              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Ask a question, attach a file for RAG grounding, or start from one of these prompts.
              </p>

              <div className="mt-8 grid w-full max-w-lg grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                {[
                  { title: 'Explain a research paper', desc: 'Break down key methodology and findings' },
                  { title: 'Help me debug this Python code', desc: 'Inspect defects, edge cases, and fixes' },
                  { title: 'Analyze this dataset', desc: 'Summarize statistical trends and outliers' },
                  { title: 'Review my resume', desc: 'Evaluate ATS alignment and missing keywords' },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => {
                      setDraft(item.title)
                      textareaRef.current?.focus()
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="text-[13px] font-semibold text-[var(--text-primary)]">{item.title}</div>
                    <div className="mt-0.5 line-clamp-1 text-[12px] text-[var(--text-secondary)]">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {messages.map((m) =>
              m.role === 'user' ? (
                <UserMessage key={m.id} content={m.content} time={m.created_at} />
              ) : (
                <AssistantMessage key={m.id} content={m.content} time={m.created_at} dark={dark} />
              )
            )}

            {streamingText !== null && (
              <AssistantMessage content={streamingText} time="" dark={dark} isStreaming />
            )}

            {aiNotice && (
              <div className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-[12.5px] font-medium text-amber-900 dark:text-amber-200">
                {aiNotice}
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-[12.5px] font-medium text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-app)]">
        <div className="mx-auto max-w-[820px] px-4 py-3 sm:px-6">
          {sttListening && (
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] font-medium text-red-700 dark:text-red-300">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              <span>Listening... Speak now</span>
            </div>
          )}
          {sttError && (
            <div className="mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[12px] text-red-700 dark:text-red-300">
              {sttError}
            </div>
          )}

          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-sm)] focus-within:border-[var(--accent)]">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              rows={1}
              disabled={sending}
              placeholder="Message SarojAstra AI..."
              className="w-full resize-none bg-transparent text-[14px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none disabled:opacity-50"
              style={{ overflowY: 'hidden', height: 'auto', minHeight: '24px', maxHeight: '220px' }}
            />

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
                  title="Attach file for RAG"
                  aria-label="Attach file"
                >
                  <Paperclip size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => setUseWebSearch((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    useWebSearch
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Toggle web search"
                >
                  <Globe size={13} />
                  <span>Web</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUseRag((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    useRag
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Toggle document RAG context"
                >
                  <Layers size={13} />
                  <span>Docs</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUseMemory((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    useMemory
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Toggle long-term memory context"
                >
                  <Brain size={13} />
                  <span className="hidden sm:inline">Memory</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {sttSupported ? (
                  <button
                    type="button"
                    onClick={handleMicClick}
                    title={sttListening ? 'Stop listening' : 'Voice to text'}
                    aria-label={sttListening ? 'Stop listening' : 'Voice input'}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                      sttListening
                        ? 'border-red-500 bg-red-600 text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sttListening ? <Square size={12} /> : <Mic size={15} />}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50"
                    title="Speech recognition not supported"
                  >
                    <MicOff size={15} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={send}
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors disabled:opacity-40"
                >
                  {sending ? <Loader2 size={14} className="animate-spin" /> : <ArrowUp size={15} />}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-2 text-center text-[11.5px] text-[var(--text-muted)]">
            Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}

function UserMessage({ content, time }: { content: string; time: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[82%] sm:max-w-[72%]">
        <div className="rounded-2xl rounded-tr-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-[14px] leading-relaxed text-[var(--text-primary)]">
          {content}
        </div>
        {time && (
          <p className="mt-1 text-right text-[11px] text-[var(--text-muted)]">
            {formatTime(time)}
          </p>
        )}
      </div>
    </div>
  )
}

function AssistantMessage({
  content,
  time,
  dark,
  isStreaming = false,
}: {
  content: string
  time: string
  dark: boolean
  isStreaming?: boolean
}) {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <LogoMark size={16} variant="icon" dark={dark} />
      </div>

      <div className="min-w-0 flex-1">
        <MarkdownRenderer content={content || ''} dark={dark} />
        {time && !isStreaming && (
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{formatTime(time)}</p>
        )}
        {isStreaming && !content && (
          <div className="flex h-5 items-center text-[var(--text-muted)]">
            <Loader2 size={14} className="animate-spin text-[var(--accent-text)]" />
          </div>
        )}
      </div>
    </div>
  )
}
