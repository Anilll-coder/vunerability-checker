import { X, Sparkles, AlertCircle, CheckCircle2, Terminal } from 'lucide-react'
import PatchTabs from './PatchTabs'

export default function AISuggestions({ open, onClose, loading, suggestions, error }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" onClick={onClose} />
      )}

      <div
        className={`fixed top-0 right-0 h-full w-full max-w-xl bg-[#0d1117] border-l border-[#30363d] z-50 overflow-y-auto transition-all duration-500 ease-in-out shadow-[0_0_100px_rgba(0,0,0,0.8)] ${
          open ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
        }`}
      >
        <div className="p-8">
          <div className="flex items-center justify-between mb-10 pb-6 border-b border-[#21262d]">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-2xl shadow-lg shadow-purple-500/5">
                <Sparkles className="w-6 h-6 text-[#a371f7]" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">AI Remediation Lab</h2>
                <p className="text-[10px] font-bold text-[#8b949e] uppercase tracking-[0.2em] mt-1">Autonomous Fix Generation</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-3 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-2xl transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {loading && (
            <div className="flex flex-col items-center py-24 gap-6 text-center">
              <div className="relative">
                <div className="w-16 h-16 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                <Terminal className="w-6 h-6 text-purple-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <div>
                <p className="text-white text-sm font-bold uppercase tracking-widest animate-pulse">Analyzing Vulnerabilities</p>
                <p className="text-[#8b949e] text-xs font-mono mt-2 tracking-tight italic">Chaining remediation logic for detected exposures…</p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="bg-red-500/5 border border-red-500/20 rounded-3xl p-6 flex flex-col items-center gap-4 text-center">
              <AlertCircle className="w-8 h-8 text-red-500" />
              <div>
                <p className="text-white font-bold uppercase text-[10px] tracking-widest">Model Processing Error</p>
                <p className="text-[#8b949e] text-xs mt-2 italic leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {suggestions && !loading && (
            <div className="space-y-6">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  className="bg-[#161b22]/40 border border-[#21262d] rounded-[2rem] p-6 fade-in shadow-xl hover:border-[#30363d] transition-all"
                  style={{ animationDelay: `${i * 0.08}s`, opacity: 0 }}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    <p className="font-mono text-[#79c0ff] text-xs font-bold truncate break-all selection:bg-blue-500/30">{s.asset}</p>
                  </div>

                  <div className="space-y-4">
                    <p className="text-[10px] font-bold text-[#484f58] uppercase tracking-[0.2em] mb-2">Recommended Actions</p>
                    <ul className="space-y-3">
                      {(s.fixes || []).map((fix, j) => (
                        <li key={j} className="flex gap-4 text-[13px] leading-relaxed text-[#8b949e] group">
                          <CheckCircle2 className="w-4 h-4 text-[#3fb950] shrink-0 mt-0.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                          <span className="group-hover:text-[#e6edf3] transition-colors">{fix}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {s.patches?.length > 0 && (
                    <div className="mt-8 pt-8 border-t border-[#21262d]">
                       <p className="text-[10px] font-bold text-[#484f58] uppercase tracking-[0.2em] mb-4">Configuration Patch</p>
                       <PatchTabs patches={s.patches} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          
          <div className="mt-12 text-center text-[10px] text-[#484f58] font-bold uppercase tracking-[0.4em] pb-12">
            AI-Augmented Security Intelligence
          </div>
        </div>
      </div>
    </>
  )
}
