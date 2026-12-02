import { useState } from 'react'
import { Copy, Check, Code, ExternalLink, Table as TableIcon } from 'lucide-react'

export default function MarkdownRenderer({ content, dark = true }: { content: string; dark?: boolean }) {
  if (!content) return null

  const cleanedContent = content
    .replace(/<\/?(div|span|p|br|table|tr|td|th)\b[^>]*>/gi, '')
    .replace(/\r\n/g, '\n')

  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g
  const parts: { type: 'text' | 'code'; content: string; language?: string }[] = []

  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = codeBlockRegex.exec(cleanedContent)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: cleanedContent.slice(lastIndex, match.index) })
    }
    parts.push({
      type: 'code',
      language: match[1].trim() || 'code',
      content: match[2],
    })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < cleanedContent.length) {
    parts.push({ type: 'text', content: cleanedContent.slice(lastIndex) })
  }

  return (
    <div className="prose-chat">
      {parts.map((part, index) =>
        part.type === 'code' ? (
          <CodeBlock key={index} code={part.content} language={part.language || 'code'} />
        ) : (
          <FormattedBlock key={index} text={part.content} dark={dark} />
        )
      )}
    </div>
  )
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false)

  const copyCode = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 font-mono font-medium text-[var(--accent-text)]">
          <Code size={13} />
          <span>{language}</span>
        </div>
        <button
          type="button"
          onClick={copyCode}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          {copied ? (
            <>
              <Check size={12} className="text-[var(--status-success)]" />
              <span className="font-semibold text-[var(--status-success)]">Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto bg-[var(--bg-app)] p-4 font-mono text-[12.5px] leading-relaxed text-[var(--text-primary)]">
        <pre className="whitespace-pre">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  )
}

function TableBlock({ rawTable, dark }: { rawTable: string; dark: boolean }) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [copied, setCopied] = useState(false)

  const lines = rawTable
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length < 2) return null

  const parseRow = (line: string) =>
    line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim())

  const sepIdx = lines.findIndex((l) => /^[|\s]*:?[-]{2,}:?[|\s-:]*$/.test(l))

  let headerCells: string[] = []
  let dataRows: string[][] = []

  if (sepIdx > 0) {
    headerCells = parseRow(lines[0])
    dataRows = lines
      .slice(1)
      .filter((_, i) => i !== sepIdx - 1)
      .map(parseRow)
      .filter((r) => r.length > 0 && r.some((c) => c.length > 0))
  } else {
    headerCells = parseRow(lines[0])
    dataRows = lines
      .slice(1)
      .map(parseRow)
      .filter((r) => r.length > 0)
  }

  const colCount = Math.max(headerCells.length, ...dataRows.map((r) => r.length))
  while (headerCells.length < colCount) {
    headerCells.push(`Column ${headerCells.length + 1}`)
  }
  dataRows = dataRows.map((row) => {
    const copy = [...row]
    while (copy.length < colCount) copy.push('')
    return copy
  })

  const copyTableAsCsv = () => {
    const csvContent = [headerCells.join(','), ...dataRows.map((r) => r.join(','))].join('\n')
    navigator.clipboard.writeText(csvContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-[12px]">
        <div className="flex items-center gap-2 font-medium">
          <TableIcon size={14} className="text-[var(--accent-text)]" />
          <span className="font-semibold text-[var(--text-primary)]">Structured Table</span>
          <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
            {dataRows.length} {dataRows.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                viewMode === 'cards'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Cards
            </button>
          </div>

          <button
            type="button"
            onClick={copyTableAsCsv}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            {copied ? (
              <>
                <Check size={12} className="text-[var(--status-success)]" />
                <span className="font-semibold text-[var(--status-success)]">Copied CSV</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy CSV</span>
              </>
            )}
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-subtle)]">
                {headerCells.map((h, idx) => (
                  <th key={idx} className="whitespace-nowrap px-4 py-2.5 font-semibold text-[var(--text-primary)]">
                    {renderInlineFormatting(h, dark)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {dataRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 text-[var(--text-secondary)]">
                      {renderInlineFormatting(cell, dark)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
          {dataRows.map((row, rIdx) => (
            <div
              key={rIdx}
              className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3"
            >
              {headerCells.map((h, cIdx) => (
                <div key={cIdx} className="flex flex-col text-[12px]">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                    {h}
                  </span>
                  <span className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {renderInlineFormatting(row[cIdx] || '-', dark)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function FormattedBlock({ text, dark }: { text: string; dark: boolean }) {
  const lines = text.split('\n')
  const segments: Array<{ type: 'table'; raw: string } | { type: 'lines'; lines: string[] }> = []

  let currentLines: string[] = []
  let tableBuffer: string[] = []
  let inTable = false

  const isTableRow = (line: string) => {
    const trimmed = line.trim()
    return trimmed.length > 2 && (trimmed.startsWith('|') || (trimmed.includes('|') && trimmed.endsWith('|')))
  }

  const isSeparator = (line: string) => {
    const trimmed = line.trim()
    return /^[|\s]*:?[-]{2,}:?[|\s-:]*$/.test(trimmed)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    if (/^[+\-=]{3,}$/.test(trimmed)) {
      continue
    }

    if (isTableRow(line)) {
      if (!inTable) {
        const nextLine = i + 1 < lines.length ? lines[i + 1] : ''
        if (isSeparator(nextLine) || tableBuffer.length > 0 || isSeparator(line)) {
          inTable = true
          if (currentLines.length > 0) {
            segments.push({ type: 'lines', lines: [...currentLines] })
            currentLines = []
          }
          tableBuffer.push(line)
        } else {
          currentLines.push(line)
        }
      } else {
        tableBuffer.push(line)
      }
    } else {
      if (inTable) {
        if (tableBuffer.length >= 2) {
          segments.push({ type: 'table', raw: tableBuffer.join('\n') })
        } else {
          currentLines.push(...tableBuffer)
        }
        tableBuffer = []
        inTable = false
      }
      currentLines.push(line)
    }
  }

  if (tableBuffer.length >= 2) {
    segments.push({ type: 'table', raw: tableBuffer.join('\n') })
  } else if (tableBuffer.length > 0) {
    currentLines.push(...tableBuffer)
  }

  if (currentLines.length > 0) {
    segments.push({ type: 'lines', lines: currentLines })
  }

  return (
    <>
      {segments.map((seg, sIdx) => {
        if (seg.type === 'table') {
          return <TableBlock key={sIdx} rawTable={seg.raw} dark={dark} />
        }

        return (
          <div key={sIdx} className="space-y-1.5">
            {seg.lines.map((line, lIdx) => {
              const trimmed = line.trim()
              if (!trimmed) return null
              if (/^[|\s]*:?[-]{2,}:?[|\s-:]*$/.test(trimmed)) return null

              if (trimmed.startsWith('#')) {
                const level = (trimmed.match(/^#+/) || ['#'])[0].length
                const headerText = trimmed.replace(/^#+\s*/, '')
                if (level === 1) {
                  return (
                    <h1 key={lIdx} className="mt-3 mb-1 text-[17px] font-bold text-[var(--text-primary)]">
                      {headerText}
                    </h1>
                  )
                }
                if (level === 2) {
                  return (
                    <h2 key={lIdx} className="mt-2.5 mb-1 text-[15.5px] font-bold text-[var(--text-primary)]">
                      {headerText}
                    </h2>
                  )
                }
                return (
                  <h3 key={lIdx} className="mt-2 mb-1 text-[14px] font-semibold text-[var(--text-primary)]">
                    {headerText}
                  </h3>
                )
              }

              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                const bulletText = trimmed.slice(2)
                return (
                  <div key={lIdx} className="flex items-start gap-2.5 pl-1.5 text-[var(--text-primary)]">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    <span>{renderInlineFormatting(bulletText, dark)}</span>
                  </div>
                )
              }

              const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/)
              if (numMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1.5 text-[var(--text-primary)]">
                    <span className="text-[12.5px] font-semibold text-[var(--accent-text)]">{numMatch[1]}.</span>
                    <span>{renderInlineFormatting(numMatch[2], dark)}</span>
                  </div>
                )
              }

              return (
                <p key={lIdx} className="text-[var(--text-primary)]">
                  {renderInlineFormatting(line, dark)}
                </p>
              )
            })}
          </div>
        )
      })}
    </>
  )
}

function renderInlineFormatting(text: string, _dark: boolean) {
  const imgRegex = /!\[([^\]]*)\]\(([^)]+)\)/g
  const parts: (string | JSX.Element)[] = []
  let lastIdx = 0
  let imgMatch: RegExpExecArray | null

  while ((imgMatch = imgRegex.exec(text)) !== null) {
    if (imgMatch.index > lastIdx) {
      parts.push(text.slice(lastIdx, imgMatch.index))
    }
    const alt = imgMatch[1]
    const src = imgMatch[2]
    parts.push(
      <span
        key={`img-${imgMatch.index}`}
        className="my-2 block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
      >
        <img src={src} alt={alt || 'Rendered Image'} className="mx-auto max-h-80 w-auto rounded-lg object-contain" />
      </span>
    )
    lastIdx = imgMatch.index + imgMatch[0].length
  }
  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx))
  }

  return parts.map((part, pIdx) => {
    if (typeof part !== 'string') return part

    const inlineRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g
    const subParts = part.split(inlineRegex)

    return (
      <span key={pIdx}>
        {subParts.map((sub, index) => {
          if (sub.startsWith('`') && sub.endsWith('`')) {
            return (
              <code
                key={index}
                className="mx-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--text-primary)]"
              >
                {sub.slice(1, -1)}
              </code>
            )
          }
          if (sub.startsWith('**') && sub.endsWith('**')) {
            return (
              <strong key={index} className="font-semibold text-[var(--text-primary)]">
                {sub.slice(2, -2)}
              </strong>
            )
          }
          if (sub.startsWith('*') && sub.endsWith('*')) {
            return (
              <em key={index} className="italic text-[var(--text-secondary)]">
                {sub.slice(1, -1)}
              </em>
            )
          }
          const linkMatch = sub.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
          if (linkMatch) {
            return (
              <a
                key={index}
                href={linkMatch[2]}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--accent-text)] underline underline-offset-2 hover:opacity-80 transition-opacity"
              >
                <span>{linkMatch[1]}</span>
                <ExternalLink size={11} />
              </a>
            )
          }
          return sub
        })}
      </span>
    )
  })
}
