export default function About() {
  return (
    <section id="about" className="scroll-mt-16 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-20">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6">
        <div className="max-w-[66ch] space-y-4">
          <h2 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[34px]">
            About SarojAstra AI
          </h2>
          <p className="text-[15.5px] leading-[1.65] text-[var(--text-secondary)]">
            SarojAstra AI is a unified productivity workspace that combines conversational AI, full-document search, web grounding, and practical engineering tools in one place. It helps users move smoothly between chat, document analysis, coding, data profiling, and visual generation without switching across disconnected apps.
          </p>
        </div>
      </div>
    </section>
  )
}
