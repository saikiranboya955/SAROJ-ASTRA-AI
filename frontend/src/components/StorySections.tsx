import { motion } from 'motion/react'
import { MessageSquare, Globe, FileText, Code2, Layers, Cpu, Database, Link, UploadCloud, FileSearch, CheckCircle2 } from 'lucide-react'

const SECTIONS = [
  {
    id: 'conversation',
    title: 'Fluid Conversation',
    subtitle: 'Context-aware, memory-driven interactions.',
    description: 'SarojAstra handles complex conversations effortlessly. With long-term memory and intelligent model routing, it remembers past context and automatically selects the most capable model for your specific query.',
    icon: MessageSquare,
    features: ['Long-term Memory', 'Intelligent Routing', 'Multi-turn Context'],
    mockup: (
      <div className="bg-[#121418] border border-white/10 rounded-xl p-5 shadow-2xl">
        <div className="flex flex-col gap-4">
          <div className="self-end bg-[#2a2d35] rounded-xl rounded-tr-sm px-4 py-2 text-[13px] text-white/90">
            Based on our previous discussion about system architecture, how should we handle state?
          </div>
          <div className="self-start bg-[#0e1014] border border-white/5 rounded-xl rounded-tl-sm px-4 py-3 text-[13px] text-white/70">
            <p className="text-[#00d2ff] font-medium mb-1 flex items-center gap-2">
              <Database size={14}/> Memory Retrieved
            </p>
            Since we agreed on using a local-first approach for SarojAstra, I recommend using an embedded state store synchronized with our React context...
          </div>
        </div>
      </div>
    )
  },
  {
    id: 'research',
    title: 'Real-time Research',
    subtitle: 'Grounded in current, live information.',
    description: 'Stop relying on outdated training data. When your question requires facts, SarojAstra autonomously browses the web, extracts relevant data from live pages, and synthesizes answers with exact citations.',
    icon: Globe,
    reverse: true,
    features: ['Live Web Search', 'Source Citations', 'Autonomous Browsing'],
    mockup: (
      <div className="bg-[#121418] border border-white/10 rounded-xl p-5 shadow-2xl">
         <div className="flex items-center gap-2 mb-3 text-[12px] text-emerald-400">
           <Link size={14} /> Searching the web...
         </div>
         <div className="flex gap-2 mb-4">
           <div className="bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white/50 truncate max-w-[120px]">github.com/react</div>
           <div className="bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white/50 truncate max-w-[120px]">react.dev/blog</div>
         </div>
         <div className="text-[13px] text-white/80 leading-relaxed">
           According to the latest release notes on React.dev, the new compiler is now in beta. It automatically memorizes components...
         </div>
      </div>
    )
  },
  {
    id: 'documents',
    title: 'Document Intelligence',
    subtitle: 'Upload, Index, Retrieve, Ground.',
    description: 'Transform static files into interactive knowledge. SarojAstra natively processes PDFs, documents, and datasets using advanced RAG (Retrieval-Augmented Generation) so you can chat directly with your own data.',
    icon: FileText,
    features: ['Vector Retrieval', 'Multi-file Support', 'Instant Indexing'],
    mockup: (
      <div className="bg-[#121418] border border-white/10 rounded-xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10"><FileSearch size={100}/></div>
        <div className="flex flex-col gap-3 relative z-10">
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 p-3 rounded-lg">
            <UploadCloud size={18} className="text-[#00d2ff]" />
            <div>
              <div className="text-[12px] text-white/90">Q3_Financial_Report.pdf</div>
              <div className="text-[10px] text-white/40">Indexed • 42 pages</div>
            </div>
          </div>
          <div className="text-[13px] text-white/80 bg-[#0e1014] p-3 rounded-lg border border-white/5">
            "Based on page 14 of the Q3 Report, operational costs decreased by 12% compared to Q2..."
          </div>
        </div>
      </div>
    )
  },
  {
    id: 'developer',
    title: 'Developer Workflows',
    subtitle: 'Build, debug, and innovate faster.',
    description: 'A deeply integrated code assistant. Generate boilerplate, refactor legacy systems, explain complex logic, or detect defects. SarojAstra understands your codebase and helps you write clean, production-ready code.',
    icon: Code2,
    reverse: true,
    features: ['Code Generation', 'Defect Detection', 'Architecture Design'],
    mockup: (
      <div className="bg-[#0d1117] border border-white/10 rounded-xl shadow-2xl overflow-hidden font-mono text-[12px]">
        <div className="bg-[#161b22] px-4 py-2 border-b border-white/10 flex items-center gap-2 text-white/50">
           <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
           <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
           <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
           <span className="ml-2 text-[11px]">app.py</span>
        </div>
        <div className="p-4 text-white/80">
          <div className="flex"><span className="text-white/30 mr-4">1</span><span className="text-[#ff7b72]">def</span> <span className="text-[#d2a8ff]">process_data</span>(data: <span className="text-[#ff7b72]">list</span>):</div>
          <div className="flex"><span className="text-white/30 mr-4">2</span>    <span className="text-[#8b949e]"># Optimized generator expression</span></div>
          <div className="flex"><span className="text-white/30 mr-4">3</span>    <span className="text-[#ff7b72]">return</span> (x * <span className="text-[#79c0ff]">2</span> <span className="text-[#ff7b72]">for</span> x <span className="text-[#ff7b72]">in</span> data <span className="text-[#ff7b72]">if</span> x {'>'} <span className="text-[#79c0ff]">0</span>)</div>
        </div>
      </div>
    )
  },
  {
    id: 'online-offline',
    title: 'Hybrid Intelligence',
    subtitle: 'Cloud power when online. Privacy when offline.',
    description: 'SarojAstra is designed for absolute flexibility. Connect to tier-1 cloud models (like OpenAI, Groq) when you need massive reasoning power, or seamlessly switch to local Ollama models when you require 100% privacy and air-gapped security.',
    icon: Cpu,
    features: ['Local Ollama Integration', 'Air-gapped Privacy', 'Zero-latency Fallback'],
    mockup: (
      <div className="bg-[#121418] border border-white/10 rounded-xl p-5 shadow-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-[#0e1014]">
          <div className="flex items-center gap-3">
             <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"/>
             <span className="text-[13px] text-white/90">Cloud Intelligence</span>
          </div>
          <span className="text-[11px] text-white/40">Active</span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-white/5">
          <div className="flex items-center gap-3">
             <div className="w-2 h-2 rounded-full bg-[#00d2ff] shadow-[0_0_10px_rgba(0,210,255,0.5)]"/>
             <span className="text-[13px] text-white/90">Local Engine (Llama 3)</span>
          </div>
          <span className="text-[11px] text-white/80 bg-white/10 px-2 py-0.5 rounded">Ready</span>
        </div>
      </div>
    )
  }
]

export default function StorySections() {
  return (
    <section id="capabilities" className="py-24 max-w-[1200px] mx-auto px-6 space-y-32">
      <div className="text-center max-w-2xl mx-auto mb-20">
        <h2 className="text-[32px] md:text-[48px] font-bold text-white tracking-tight mb-4">
          One workspace.<br/><span className="text-white/40">Different kinds of work.</span>
        </h2>
      </div>

      {SECTIONS.map((section, idx) => (
        <div key={section.id} className={`flex flex-col ${section.reverse ? 'lg:flex-row-reverse' : 'lg:flex-row'} gap-12 lg:gap-24 items-center`}>
          
          <div className="flex-1 space-y-6">
            <div className="flex items-center gap-3 text-[#00d2ff] mb-2">
              <section.icon size={20} />
              <span className="text-[13px] font-semibold tracking-wider uppercase">{section.title}</span>
            </div>
            <h3 className="text-[28px] md:text-[36px] font-bold text-white leading-tight">
              {section.subtitle}
            </h3>
            <p className="text-[16px] leading-relaxed text-white/60">
              {section.description}
            </p>
            
            <ul className="pt-4 space-y-3">
              {section.features.map(feat => (
                <li key={feat} className="flex items-center gap-3 text-[14px] text-white/70">
                  <CheckCircle2 size={16} className="text-[#00d2ff]/50" />
                  {feat}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex-1 w-full relative">
            {/* Subtle glow behind mockups */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-[#00d2ff]/5 blur-[80px] -z-10 rounded-full" />
            {section.mockup}
          </div>

        </div>
      ))}
    </section>
  )
}
