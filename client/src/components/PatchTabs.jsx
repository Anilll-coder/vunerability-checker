import { useState } from 'react'
import { Server, Cloud, FileCode, Shield, Check, Copy, Code2 } from 'lucide-react'

const TYPE_META = {
  nginx:      { label: 'nginx',      icon: Server,   color: '#3fb950' },
  cloudflare: { label: 'Cloudflare', icon: Cloud,    color: '#f59f00' },
  htaccess:   { label: '.htaccess',  icon: FileCode, color: '#79c0ff' },
  iptables:   { icon: Shield,   color: '#a371f7',   label: 'iptables' },
}

export default function PatchTabs({ patches }) {
  const [active, setActive] = useState(0)
  const [copied, setCopied] = useState(false)

  if (!patches?.length) return null
  const current = patches[active]
  const meta = TYPE_META[current.type] ?? { label: current.type, icon: Code2, color: '#8b949e' }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.content ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { }
  }

  return (
    <div className="mt-4 border border-[#21262d] rounded-2xl overflow-hidden bg-[#0d1117] shadow-xl">
      {/* Tab Controls */}
      <div className="flex items-center border-b border-[#21262d] bg-[#161b22]/50 px-2 pt-1 gap-1">
        {patches.map((p, i) => {
          const m = TYPE_META[p.type] ?? { label: p.type, icon: Code2, color: '#8b949e' }
          const Icon = m.icon
          const isActive = i === active
          return (
            <button
              key={i}
              onClick={() => { setActive(i); setCopied(false) }}
              className={`flex items-center gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-widest transition-all border-b-2 relative ${
                isActive
                  ? 'border-[#58a6ff] text-white bg-[#0d1117]/80 rounded-t-xl'
                  : 'border-transparent text-[#484f58] hover:text-[#8b949e]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? '' : 'opacity-40'}`} style={{ color: isActive ? m.color : undefined }} />
              <span>{m.label}</span>
            </button>
          )
        })}
        
        <div className="ml-auto flex items-center pr-3 pb-1">
          <button
            onClick={copy}
            className={`flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${
              copied ? 'text-[#3fb950] bg-[#3fb950]/10' : 'text-[#8b949e] hover:text-white hover:bg-[#21262d]'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Patch'}
          </button>
        </div>
      </div>

      {/* Editor Content */}
      <div className="relative group">
        <div className="absolute top-3 right-4 opacity-30 group-hover:opacity-100 transition-opacity">
           <span className="text-[10px] font-bold font-mono text-[#484f58] uppercase px-2 py-0.5 rounded border border-[#21262d] bg-[#0d1117]">Remediation Config</span>
        </div>
        
        {current.filename && (
          <div className="px-5 pt-4 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
            <p className="font-mono text-[11px] font-bold text-[#8b949e]">
              {current.filename}
            </p>
          </div>
        )}
        
        <div className="p-5 max-h-[400px] overflow-auto custom-scrollbar">
          <pre className="font-mono text-[12px] text-[#e6edf3] leading-relaxed selection:bg-[#58a6ff]/30">
{current.content ?? '/* No configuration generated */'}
          </pre>
        </div>
      </div>
    </div>
  )
}
