import { useCallback, useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { api, type Conversation, type AIStatus } from '../lib/api'
import WorkspaceSidebar from '../components/workspace/WorkspaceSidebar'
import WorkspaceTopBar from '../components/workspace/WorkspaceTopBar'
import ChatPanel from '../components/workspace/ChatPanel'
import ProfileView from '../components/workspace/ProfileView'
import SettingsView from '../components/workspace/SettingsView'
import {
  RAGDocumentView,
  MemoryView,
  ResumeAnalyzerView,
  InterviewCoachView,
  YouTubeSummarizerView,
  CodeAssistantView,
  ImageAnalyzerView,
  OCRView,
  DataAnalyzerView,
  NotesView,
  EmailGeneratorView,
  VoiceAssistantView,
  PromptLibraryView,
  HistoryView,
} from '../components/workspace/ToolsViews'
import GlobalSearchModal from '../components/workspace/GlobalSearchModal'
import DashboardView from '../components/workspace/DashboardView'
import AIWorkshopView from '../components/workspace/AIWorkshopView'
import ImageGenerationView from '../components/workspace/ImageGenerationView'
import { useTheme } from '../lib/theme'

export default function WorkspacePage({ initialView = 'chat' }: { initialView?: string }) {
  const { isAuthenticated } = useAuth()
  const { isDark: dark, toggleTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const queryView = searchParams.get('view')
  const resolvedInitialView = queryView || initialView
  const [active, setActive] = useState(resolvedInitialView)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null)
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null)
  const [selectedModel, setSelectedModel] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null)

  useEffect(() => {
    setActive(queryView || initialView)
  }, [initialView, queryView])

  useEffect(() => {
    if (isAuthenticated) {
      api
        .getAiStatus()
        .then(setAiStatus)
        .catch(() => {
          setAiStatus({
            provider: 'ollama',
            connected: false,
            model: '',
            model_available: false,
            status: 'not_connected',
            internet_connected: true,
          })
        })
    }
  }, [isAuthenticated])

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true)
    try {
      const response = await api.listConversations()
      setConversations(response.conversations)
      if (response.conversations.length > 0) {
        setSelectedConversationId((prev) => prev ?? response.conversations[0].id)
      }
    } finally {
      setLoadingConversations(false)
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      loadConversations()
    }
  }, [isAuthenticated, loadConversations])

  const createConversation = async () => {
    const conversation = await api.createConversation('New Chat')
    setConversations((prev) => [conversation, ...prev])
    setSelectedConversationId(conversation.id)
    setActive('chat')
    setSidebarOpen(false)
  }

  const deleteConversation = async (id: number) => {
    await api.deleteConversation(id)
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id)
      if (selectedConversationId === id) {
        setSelectedConversationId(remaining[0]?.id ?? null)
      }
      return remaining
    })
  }

  const renameConversation = async (id: number, title: string) => {
    await api.updateConversation(id, title)
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)))
  }

  const handleSearchResultSelect = (type: string, targetId: string | number) => {
    if (type === 'conversation') {
      setSelectedConversationId(Number(targetId))
      setActive('chat')
    } else if (type === 'document') {
      setActive('rag')
    } else if (type === 'memory') {
      setActive('memory')
    } else if (type === 'note') {
      setActive('notes')
    } else if (type === 'prompt') {
      setActive('prompts')
    }
    setSearchOpen(false)
  }

  const handleUsePrompt = async (promptText: string) => {
    setPendingPrompt(promptText)
    if (!selectedConversationId) {
      try {
        const conversation = await api.createConversation('New Chat')
        setConversations((prev) => [conversation, ...prev])
        setSelectedConversationId(conversation.id)
      } catch {
        // Proceed to chat view even if creation fails
      }
    }
    setActive('chat')
  }

  const navigateTool = (toolId: string) => {
    const map: Record<string, string> = {
      resume_analyzer: 'resume',
      interview_coach: 'interview',
      youtube_summarizer: 'youtube',
      code_assistant: 'code',
      data_analyzer: 'data',
      voice_assistant: 'voice',
    }
    setActive(map[toolId] ?? toolId)
    setSidebarOpen(false)
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <GlobalSearchModal
        dark={dark}
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={handleSearchResultSelect}
      />

      {sidebarOpen && (
        <div
          className="sidebar-overlay lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <WorkspaceSidebar
          dark={dark}
          active={active}
          onNavigate={(id) => {
            setActive(id)
            setSidebarOpen(false)
          }}
          conversations={conversations}
          selectedConversationId={selectedConversationId}
          onSelectConversation={(id) => {
            setSelectedConversationId(id)
            setActive('chat')
            setSidebarOpen(false)
          }}
          onCreateConversation={createConversation}
          onDeleteConversation={deleteConversation}
          onRenameConversation={renameConversation}
          loadingConversations={loadingConversations}
          onOpenSearch={() => {
            setSidebarOpen(false)
            setSearchOpen(true)
          }}
          onCloseMobile={() => setSidebarOpen(false)}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceTopBar
          dark={dark}
          onToggleTheme={toggleTheme}
          onNavigate={setActive}
          onOpenSearch={() => setSearchOpen(true)}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          aiStatus={aiStatus}
          activeView={active}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
        />

        <div className="flex min-h-0 flex-1">
          {active === 'profile' ? (
            <ProfileView dark={dark} />
          ) : active === 'settings' ? (
            <SettingsView dark={dark} onToggleTheme={toggleTheme} aiStatus={aiStatus} />
          ) : active === 'rag' ? (
            <RAGDocumentView dark={dark} />
          ) : active === 'memory' ? (
            <MemoryView dark={dark} />
          ) : active === 'resume' ? (
            <ResumeAnalyzerView dark={dark} />
          ) : active === 'interview' ? (
            <InterviewCoachView dark={dark} />
          ) : active === 'youtube' ? (
            <YouTubeSummarizerView dark={dark} />
          ) : active === 'code' ? (
            <CodeAssistantView dark={dark} />
          ) : active === 'image' ? (
            <ImageAnalyzerView dark={dark} />
          ) : active === 'ocr' ? (
            <OCRView dark={dark} />
          ) : active === 'data' ? (
            <DataAnalyzerView dark={dark} />
          ) : active === 'notes' ? (
            <NotesView dark={dark} />
          ) : active === 'email' ? (
            <EmailGeneratorView dark={dark} />
          ) : active === 'voice' ? (
            <VoiceAssistantView dark={dark} />
          ) : active === 'prompts' ? (
            <PromptLibraryView dark={dark} onUsePrompt={handleUsePrompt} />
          ) : active === 'history' ? (
            <HistoryView
              dark={dark}
              onSelectConversation={(id) => {
                setSelectedConversationId(id)
                setActive('chat')
              }}
            />
          ) : active === 'dashboard' ? (
            <DashboardView
              dark={dark}
              onNavigate={setActive}
              onSelectConversation={(id) => {
                setSelectedConversationId(id)
                setActive('chat')
              }}
              onCreateConversation={createConversation}
              aiStatus={aiStatus}
            />
          ) : active === 'workshop' || active === 'ai-workspace' ? (
            <AIWorkshopView dark={dark} onNavigateTool={navigateTool} />
          ) : active === 'image-gen' ? (
            <ImageGenerationView dark={dark} />
          ) : (
            <ChatPanel
              dark={dark}
              conversationId={selectedConversationId}
              selectedModel={selectedModel}
              onConversationTitleUpdate={(id, title) => {
                setConversations((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, title } : c))
                )
              }}
              pendingPrompt={pendingPrompt}
              onPendingPromptConsumed={() => setPendingPrompt(null)}
              onNavigateTool={navigateTool}
              onCreateConversation={createConversation}
            />
          )}
        </div>
      </div>
    </div>
  )
}
