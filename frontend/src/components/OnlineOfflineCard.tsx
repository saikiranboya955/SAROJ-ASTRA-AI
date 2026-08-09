const ONLINE = ['Web Search', 'Latest Information', 'Current Knowledge']
const OFFLINE = ['Local LLM', 'RAG', 'Memory', 'Documents']

export default function OnlineOfflineCard() {
  return (
    <div className="liquid-glass rounded-2xl p-5 text-[12.5px]">
      <div className="flex items-center gap-2 mb-3">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d2ff] opacity-60" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00d2ff]" />
        </span>
        <span className="font-medium text-white/85">Online Intelligence</span>
      </div>
      <ul className="space-y-1.5 text-white/45 pl-3.5">
        {ONLINE.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div className="my-4 h-px w-full bg-white/10" />

      <div className="flex items-center gap-2 mb-3">
        <span className="inline-flex rounded-full h-1.5 w-1.5 bg-[#7c6ef6]" />
        <span className="font-medium text-white/85">Offline Intelligence</span>
      </div>
      <ul className="space-y-1.5 text-white/45 pl-3.5">
        {OFFLINE.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <p className="mt-4 text-[11px] leading-relaxed text-white/30">
        SarojAstra AI continues working without an internet connection — live information is
        simply marked unavailable until you're back online.
      </p>
    </div>
  )
}
