import { useState } from 'react'
import {
  Sparkles,
  Download,
  RefreshCw,
  Eye,
  Loader2,
  Sliders,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { api, ApiError } from '../../lib/api'

interface ImageGenerationViewProps {
  dark?: boolean
}

const PRESET_PROMPTS = [
  'Minimalist architectural pavilion made of glass and pale timber, set in a misty Nordic pine forest, soft diffuse morning light, photorealistic',
  'Clean isometric product workspace illustration with subtle slate surfaces and soft studio key lighting',
  'Macro photograph of crystal morning dew droplets resting on a deep emerald fern frond, shallow depth of field, natural morning light',
  'Artisan ceramic teapot on an untreated oak worktable, textured glaze, soft natural window illumination',
]

const ASPECT_OPTIONS = [
  { value: '1024x1024', label: 'Square (1:1 - 1024 x 1024)' },
  { value: '1536x1024', label: 'Landscape (3:2 - 1536 x 1024)' },
  { value: '1024x1536', label: 'Portrait (2:3 - 1024 x 1536)' },
]

const MODEL_OPTIONS = [
  { value: 'auto', label: 'Auto (OpenAI GPT Image / Gemini)' },
  { value: 'gpt-image-2.5-flare', label: 'OpenAI GPT Image 2.5 Flare (Fast)' },
  { value: 'gpt-image-2.5-sunburst', label: 'OpenAI GPT Image 2.5 Sunburst (Precision)' },
  { value: 'gemini-2.5-flash-image', label: 'Google Gemini Native Image' },
]

export default function ImageGenerationView({ dark: _dark }: ImageGenerationViewProps) {
  const [prompt, setPrompt] = useState(PRESET_PROMPTS[0])
  const [size, setSize] = useState('1024x1024')
  const [modelPref, setModelPref] = useState('auto')
  const [loading, setLoading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [lastPrompt, setLastPrompt] = useState<string | null>(null)
  const [revisedPrompt, setRevisedPrompt] = useState<string | null>(null)
  const [providerBadge, setProviderBadge] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<Array<{ url: string; prompt: string; badge?: string }>>([])
  const [modalOpen, setModalOpen] = useState(false)

  const handleGenerate = async (targetPrompt?: string) => {
    const activePrompt = (targetPrompt ?? prompt).trim()
    if (!activePrompt) return

    setLoading(true)
    setError(null)

    try {
      const selectedModel = modelPref === 'auto' ? undefined : modelPref
      const res = await api.generateImage(activePrompt, size, selectedModel)
      if (res.success && res.image_url) {
        const badge = [res.provider_used, res.model_used].filter(Boolean).join(' - ')
        setImageUrl(res.image_url)
        setLastPrompt(activePrompt)
        setRevisedPrompt(res.revised_prompt && res.revised_prompt !== activePrompt ? res.revised_prompt : null)
        setProviderBadge(badge || null)
        setHistory((prev) => [{ url: res.image_url!, prompt: activePrompt, badge: badge || undefined }, ...prev.slice(0, 9)])
      } else {
        setError(res.error || 'Unable to generate image. Verify provider credentials or quota.')
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Image generation service encountered an error.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (url: string) => {
    try {
      const response = await fetch(url)
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = `sarojastra-image-${Date.now()}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      window.open(url, '_blank')
    }
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-app)] px-5 py-7 sm:px-8 lg:px-10 space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
              Image Generation Studio
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              Create images from natural-language prompts across square, landscape, and portrait aspect ratios.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
            <div>
              <label htmlFor="img-gen-prompt" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Image Prompt
              </label>
              <textarea
                id="img-gen-prompt"
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the image you want to generate..."
                className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] p-3.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--input-placeholder)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="img-gen-size" className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  Aspect Ratio
                </label>
                <select
                  id="img-gen-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {ASPECT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="img-gen-model" className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  Model
                </label>
                <select
                  id="img-gen-model"
                  value={modelPref}
                  onChange={(e) => setModelPref(e.target.value)}
                  className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {MODEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={loading || !prompt.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] py-2.5 text-[13.5px] font-semibold text-white transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Generating image...</span>
                </>
              ) : (
                <>
                  <Sparkles size={15} />
                  <span>Generate Image</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
            <h2 className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              <Sliders size={14} className="text-[var(--accent-text)]" />
              <span>Example Prompts</span>
            </h2>

            <div className="space-y-2 pt-1">
              {PRESET_PROMPTS.map((preset, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setPrompt(preset)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-left text-[12.5px] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <p className="line-clamp-2 leading-relaxed">{preset}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="flex min-h-[460px] flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Output Preview
                </span>
                <div className="flex items-center gap-2">
                  {providerBadge && imageUrl && !loading && (
                    <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                      {providerBadge}
                    </span>
                  )}
                  {imageUrl && !loading && (
                    <span className="flex items-center gap-1 text-[12px] font-semibold text-[var(--status-success)]">
                      <CheckCircle2 size={14} />
                      <span>Ready</span>
                    </span>
                  )}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-[12.5px] text-[var(--status-error)]"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Image Generation Unavailable</p>
                    <p className="mt-0.5 leading-relaxed">{error}</p>
                  </div>
                </div>
              )}

              {loading ? (
                <div className="flex flex-col items-center justify-center space-y-3 py-24">
                  <Loader2 size={28} className="animate-spin text-[var(--accent-text)]" />
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">Generating image...</p>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    Requesting rendered output from configured image provider.
                  </p>
                </div>
              ) : imageUrl ? (
                <div className="space-y-3">
                  <div className="group relative flex max-h-[420px] items-center justify-center overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)]">
                    <img
                      src={imageUrl}
                      alt={lastPrompt || prompt}
                      className="max-h-[420px] w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="absolute right-3 top-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)] opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Fullscreen Preview"
                      aria-label="Fullscreen Preview"
                    >
                      <Eye size={16} />
                    </button>
                  </div>

                  {revisedPrompt && (
                    <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                      Revised prompt: {revisedPrompt}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-2 py-28 text-center">
                  <Sparkles size={28} className="text-[var(--text-muted)]" />
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">No image generated yet</p>
                  <p className="max-w-xs text-[12.5px] text-[var(--text-secondary)]">
                    Enter a prompt, choose an aspect ratio, and click Generate Image.
                  </p>
                </div>
              )}
            </div>

            {imageUrl && !loading && (
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => handleDownload(imageUrl)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] py-2 text-[13px] font-semibold text-white transition-colors"
                >
                  <Download size={15} />
                  <span>Download Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerate(lastPrompt || prompt)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <RefreshCw size={15} />
                  <span>Regenerate</span>
                </button>
              </div>
            )}
          </div>

          {history.length > 1 && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Recent Renders ({history.length})
              </h3>
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {history.map((h, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => {
                      setImageUrl(h.url)
                      setPrompt(h.prompt)
                      setLastPrompt(h.prompt)
                      setProviderBadge(h.badge || null)
                    }}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--accent)]"
                  >
                    <img src={h.url} alt={h.prompt} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {modalOpen && imageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl" onClick={(e) => e.stopPropagation()}>
            <img src={imageUrl} alt={lastPrompt || prompt} className="max-h-[82vh] w-auto rounded-xl object-contain" />
            <div className="mt-3 flex items-center justify-between gap-4 text-[12.5px] text-white">
              <span className="max-w-lg truncate">{lastPrompt || prompt}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(imageUrl)}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-white"
                >
                  <Download size={14} />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg bg-white/20 px-3 py-1.5 font-semibold text-white hover:bg-white/30"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
