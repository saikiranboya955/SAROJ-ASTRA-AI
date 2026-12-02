const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text()
  const data = text ? JSON.parse(text) : null

  if (!response.ok) {
    const message = data?.detail
      ? typeof data.detail === 'string'
        ? data.detail
        : Array.isArray(data.detail)
          ? data.detail.map((d: { msg?: string }) => d.msg || 'Validation error').join(', ')
          : 'Request failed'
      : 'Request failed'
    throw new ApiError(message, response.status)
  }

  return data as T
}

async function request<T>(path: string, options: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  const { timeoutMs = 180000, ...fetchOptions } = options
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      signal: controller.signal,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(fetchOptions.headers || {}),
      },
    })
    return await parseResponse<T>(response)
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.', 408)
    }
    const msg = err instanceof Error ? err.message : 'Unable to complete network request'
    console.error(`[API Error] ${path}:`, err)
    throw new ApiError(msg, 500)
  } finally {
    clearTimeout(timeoutId)
  }
}

export type User = {
  id: number
  email: string
  name: string
  provider: string
  is_active: boolean
  is_verified: boolean
  created_at: string
}

export type AuthResponse = {
  access_token: string
  token_type: string
  user: User
  message: string
}

export type Conversation = {
  id: number
  title: string
  created_at: string
  updated_at: string
  archived_at: string | null
}

export type Message = {
  id: number
  conversation_id: number
  role: 'user' | 'assistant' | 'system'
  content: string
  metadata: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export type ChatResponse = {
  user_message: Message
  assistant_message: Message | null
  ai_status: string
  ai_message: string | null
}

export type AIStatus = {
  provider: string
  connected: boolean
  model: string
  model_available: boolean
  status: 'connected' | 'not_connected' | 'model_missing' | 'not_configured'
  internet_connected: boolean
  cloud_configured?: boolean
  cloud_connected?: boolean
  ollama_connected?: boolean
  active_engine?: 'cloud' | 'ollama' | string
  active_provider?: string
  configured_providers?: string[]
  supports_vision?: boolean
  supports_tools?: boolean
  image_gen_configured?: boolean
  available_models?: string[]
  detail?: string
}

export type ModelInfo = {
  available_models: string[]
  default_model: string
  active_engine: string
  active_provider: string
  cloud_configured: boolean
  configured_providers: string[]
  cloud_models: string[]
  ollama_models: string[]
  routing_categories: string[]
}

export type DocumentItem = {
  id: number
  filename: string
  file_type: string
  filesize: number
  chunk_count?: number
  char_count?: number
  page_count?: number
  processing_status?: string
  extraction_status?: string
  processing_error?: string | null
  embedding_model?: string | null
  created_at: string
}

export type NoteItem = {
  id: number
  title: string
  content: string
  category: string
  tags_json: string | null
  is_pinned: boolean
  created_at: string
  updated_at: string
}

export type Note = NoteItem

export type ImageGenResult = {
  success: boolean
  image_url: string | null
  revised_prompt?: string
  provider_used?: string | null
  model_used?: string | null
  error?: string
  error_category?: string | null
}

export type PromptItem = {
  id: number
  title: string
  description: string | null
  prompt_text: string
  category: string
  is_favorite: boolean
  created_at: string
  updated_at: string
}

export const api = {
  // Auth
  login: (data: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  register: (data: { email: string; password: string; name: string; confirm_password?: string }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  me: () => request<User>('/auth/me'),

  logout: () =>
    request<{ message: string }>('/auth/logout', { method: 'POST' }),

  updateProfile: (data: { name?: string }) =>
    request<User>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  updatePassword: (data: { current_password: string; new_password: string }) =>
    request<{ message: string }>('/auth/password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  forgotPassword: (data: string | { email: string }) =>
    request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(typeof data === 'string' ? { email: data } : data),
    }),

  resetPassword: (data: { token: string; new_password: string }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getAiStatus: () => request<AIStatus>('/ai/status'),

  listAiModels: () => request<ModelInfo>('/ai/models'),

  generateImage: (prompt: string, size: string = '1024x1024', model?: string) =>
    request<ImageGenResult>('/ai/generate-image', {
      method: 'POST',
      body: JSON.stringify({ prompt, size, model }),
    }),

  // Conversations
  createConversation: (title?: string) =>
    request<Conversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ title: title || 'New conversation' }),
    }),

  listConversations: () =>
    request<{ conversations: Conversation[]; total: number }>('/conversations'),

  getConversation: (id: number) => request<Conversation>(`/conversations/${id}`),

  updateConversation: (id: number, title: string) =>
    request<Conversation>(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),

  deleteConversation: (id: number) =>
    request<void>(`/conversations/${id}`, { method: 'DELETE' }),

  listMessages: (conversationId: number) =>
    request<{ messages: Message[]; total: number }>(`/conversations/${conversationId}/messages`),

  sendMessage: (
    conversationId: number,
    content: string,
    options: { use_web_search?: boolean; use_memory?: boolean; use_rag?: boolean; preferred_model?: string } = {},
  ) =>
    request<ChatResponse>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, ...options }),
    }),

  sendMessageStream: async (
    conversationId: number,
    content: string,
    options: { use_web_search?: boolean; use_memory?: boolean; use_rag?: boolean; preferred_model?: string } = {},
    onToken?: (token: string) => void,
    onDone?: (data: { done: boolean; message_id?: number; user_message?: Message }) => void,
    onError?: (err: Error) => void
  ) => {
    try {
      const response = await fetch(`${API_BASE}/conversations/${conversationId}/messages/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ content, ...options }),
      })
      if (!response.ok) {
        const text = await response.text()
        throw new ApiError(text || 'Stream request failed', response.status)
      }
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      if (!reader) return

      let buffer = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('data: ')) {
            try {
              const data = JSON.parse(trimmed.slice(6))
              if (data.token && onToken) onToken(data.token)
              if (data.done && onDone) onDone(data)
              if (data.error && onError) onError(new Error(data.error))
            } catch { }
          }
        }
      }
    } catch (err) {
      if (onError && err instanceof Error) onError(err)
    }
  },

  listDocuments: () =>
    request<{ documents: DocumentItem[]; total: number }>('/documents'),

  uploadDocument: async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new ApiError(data.detail || 'Failed to upload document', res.status)
    }
    return res.json() as Promise<DocumentItem>
  },

  uploadDocumentWithProgress: async (
    file: File,
    onProgress?: (event: {
      stage: string
      progress: number
      current_page?: number
      total_pages?: number
      message: string
    }) => void
  ): Promise<DocumentItem> => {
    const formData = new FormData()
    formData.append('file', file)
    onProgress?.({ stage: 'uploading', progress: 5, message: 'Uploading document...' })

    const res = await fetch(`${API_BASE}/documents/upload-stream`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })

    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}))
      throw new ApiError(data.detail || 'Failed to upload document', res.status)
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let finalDoc: DocumentItem | null = null

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const raw of lines) {
        const line = raw.trim()
        if (!line) continue
        let parsed: any
        try {
          parsed = JSON.parse(line)
        } catch {
          continue
        }
        if (parsed.stage === 'error') {
          throw new ApiError(parsed.message || 'Document indexing failed', 400)
        }
        onProgress?.({
          stage: parsed.stage,
          progress: parsed.progress ?? 0,
          current_page: parsed.current_page,
          total_pages: parsed.total_pages,
          message: parsed.message || 'Processing document...',
        })
        if (parsed.document) {
          finalDoc = parsed.document as DocumentItem
        }
      }
    }

    if (!finalDoc) {
      throw new ApiError('Document ingestion completed without metadata response', 500)
    }
    return finalDoc
  },

  askDocument: (documentId: number, question: string) =>
    request<{
      document_id: number
      filename: string
      question: string
      answer: string
      total_pages?: number
      retrieved_pages?: number[]
    }>(`/documents/${documentId}/ask`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  summarizeDocument: (documentId: number) =>
    request<{
      document_id: number
      filename: string
      file_type: string
      filesize: number
      summary: string
    }>(`/documents/${documentId}/summarize`, {
      method: 'POST',
    }),

  deleteDocument: (id: number) =>
    request<void>(`/documents/${id}`, { method: 'DELETE' }),

  listMemories: () =>
    request<{ memories: Array<{ id: number; key: string; value: string; created_at: string }>; total: number }>('/memory'),

  createMemory: (key: string, value: string) =>
    request<{ id: number; key: string; value: string; created_at: string }>('/memory', {
      method: 'POST',
      body: JSON.stringify({ key, value }),
    }),

  deleteMemory: (id: number) =>
    request<void>(`/memory/${id}`, { method: 'DELETE' }),

  // Notes
  listNotes: (category?: string, search?: string) => {
    const params = new URLSearchParams()
    if (category) params.append('category', category)
    if (search) params.append('search', search)
    const q = params.toString() ? `?${params.toString()}` : ''
    return request<{ notes: NoteItem[]; total: number }>(`/notes${q}`)
  },

  createNote: (data: { title: string; content?: string; category?: string; tags?: string[]; is_pinned?: boolean }) =>
    request<NoteItem>('/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getNote: (id: number) => request<NoteItem>(`/notes/${id}`),

  updateNote: (id: number, data: { title?: string; content?: string; category?: string; tags?: string[]; is_pinned?: boolean }) =>
    request<NoteItem>(`/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteNote: (id: number) =>
    request<void>(`/notes/${id}`, { method: 'DELETE' }),

  // Prompts
  listPrompts: (category?: string, search?: string) => {
    const params = new URLSearchParams()
    if (category) params.append('category', category)
    if (search) params.append('search', search)
    const q = params.toString() ? `?${params.toString()}` : ''
    return request<{ prompts: PromptItem[]; total: number }>(`/prompts${q}`)
  },

  createPrompt: (data: { title: string; description?: string; prompt_text: string; category?: string; is_favorite?: boolean }) =>
    request<PromptItem>('/prompts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getPrompt: (id: number) => request<PromptItem>(`/prompts/${id}`),

  updatePrompt: (id: number, data: { title?: string; description?: string; prompt_text?: string; category?: string; is_favorite?: boolean }) =>
    request<PromptItem>(`/prompts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deletePrompt: (id: number) =>
    request<void>(`/prompts/${id}`, { method: 'DELETE' }),

  // Global Search
  searchGlobal: (query: string) =>
    request<{
      query: string
      results: Array<{
        type: 'conversation' | 'message' | 'document' | 'memory' | 'note' | 'prompt'
        id: number
        title: string
        snippet: string
        created_at: string
      }>
      total: number
    }>(`/search?q=${encodeURIComponent(query)}`),

  // Specialized AI Tools
  analyzeResume: (resume_text: string, target_role: string = 'Senior Software Engineer') =>
    request<any>('/tools/resume-analyzer', {
      method: 'POST',
      body: JSON.stringify({ resume_text, target_role }),
    }),

  uploadResumeFile: async (file: File, target_role: string = 'Senior Software Engineer') => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('target_role', target_role)
    const res = await fetch(`${API_BASE}/tools/resume-upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new ApiError(data.detail || 'Failed to upload and analyze resume', res.status)
    }
    return res.json()
  },

  interviewCoach: (
    role: string,
    interview_type: string,
    user_answer?: string,
    question_context?: string,
    mode: 'evaluate' | 'model_answer' = 'evaluate'
  ) =>
    request<any>('/tools/interview-coach', {
      method: 'POST',
      body: JSON.stringify({ role, interview_type, user_answer, question_context, mode }),
    }),

  summarizeYoutube: (url: string) =>
    request<any>('/tools/youtube-summarizer', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),

  codeAssistant: (payload: { code: string; action: string; language?: string; prompt_query?: string }) =>
    request<{
      action: string
      language: string
      result_code: string | null
      explanation: string
      full_markdown: string
    }>('/tools/code-assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  analyzeImage: async (file: File, prompt_query: string = 'Analyze this image in detail') => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('prompt_query', prompt_query)
    const res = await fetch(`${API_BASE}/tools/image-analyzer`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new ApiError(data.detail || 'Failed to analyze image', res.status)
    }
    return res.json() as Promise<{
      filename: string
      image_overview: string
      key_elements: string[]
      detailed_report_markdown: string
    }>
  },

  performOcr: async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch(`${API_BASE}/tools/ocr`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new ApiError(data.detail || 'Failed to perform OCR', res.status)
    }
    return res.json() as Promise<{
      filename: string
      extracted_text: string
      page_count: number
      char_count: number
      status: string
    }>
  },

  analyzeDataset: async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch(`${API_BASE}/tools/data-analyzer`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new ApiError(data.detail || 'Failed to analyze dataset', res.status)
    }
    return res.json() as Promise<{
      filename: string
      file_type: string
      filesize_bytes: number
      filesize_formatted: string
      row_count: number
      column_count: number
      headers: string[]
      columns_analysis: Record<string, any>
      correlations: Record<string, Record<string, number>>
      duplicate_rows: number
      duplicate_pct: number
      completeness_pct: number
      sample_rows: string[][]
      data_quality_issues: string[]
      natural_language_insights: string[]
      structured_report: string
    }>
  },

  cleanDataset: (payload: {
    dataset_content: string
    filename?: string
    remove_duplicates?: boolean
    missing_strategy?: string
    outlier_strategy?: string
    normalize_whitespace?: boolean
  }) =>
    request<{
      filename: string
      initial_rows: number
      cleaned_rows_count: number
      columns_count: number
      headers: string[]
      cleaned_sample: string[][]
      log: string[]
      cleaned_csv: string
      cleaned_json: string
    }>('/tools/data-analyzer/clean', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  askDataset: (payload: { dataset_content: string; filename?: string; question: string }) =>
    request<{
      question: string
      answer: string
      row_count: number
      column_count: number
    }>('/tools/data-analyzer/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateEmail: (payload: {
    purpose: string
    recipient_type?: string
    tone?: string
    language?: string
    length?: string
    context: string
  }) =>
    request<{
      subject: string
      body: string
    }>('/tools/email-generator', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}


