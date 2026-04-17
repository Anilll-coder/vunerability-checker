import { useEffect, useRef, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Skull, RefreshCw, Search, KeyRound, Move, ShieldAlert, Target, Shield, AlertTriangle, ChevronRight } from 'lucide-react'
import { postKillchain } from '../lib/api'

const SEVERITY_COLORS = {
  high: '#f85149',
  med: '#d29922',
  low: '#3fb950',
}

const PHASE_ICONS = {
  'Recon': Search,
  'Initial Access': KeyRound,
  'Lateral Movement': Move,
  'Privilege Escalation': ShieldAlert,
  'Impact': Target,
}

const TAGLINES = [
  'Simulating adversary methodology…',
  'Chaining detected vulnerabilities…',
  'Constructing attack paths…',
  'Analyzing breach vectors…',
  'Synthesizing kill chain telemetry…',
]

export default function KillChain() {
  const { scanId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const initialDomain = location.state?.scanData?.domain ?? null
  const [domain, setDomain] = useState(initialDomain)
  const [steps, setSteps] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [tagIdx, setTagIdx] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)
  const tagTimer = useRef(null)

  useEffect(() => {
    let cancelled = false
    postKillchain(scanId)
      .then((data) => {
        if (cancelled) return
        setDomain(data.domain ?? initialDomain)
        setSteps(Array.isArray(data.steps) ? data.steps : [])
      })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanId, reloadKey])

  useEffect(() => {
    if (!loading) { clearInterval(tagTimer.current); return }
    tagTimer.current = setInterval(() => setTagIdx((i) => (i + 1) % TAGLINES.length), 1800)
    return () => clearInterval(tagTimer.current)
  }, [loading])

  const run = () => {
    setLoading(true)
    setError('')
    setSteps(null)
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="min-h-[calc(100vh-49px)] bg-[#0d1117] text-[#e6edf3]">
      {/* Narrative Header */}
      <div className="border-b border-[#21262d] bg-[#0d1117]/80 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/dashboard/${scanId}`)}
            className="p-2 rounded-xl bg-[#161b22] border border-[#30363d] text-[#8b949e] hover:text-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
              <Skull className="w-4 h-4 text-red-500" />
            </div>
            <div>
              <h1 className="text-sm font-bold uppercase tracking-[0.2em] text-white">Adversary Simulation</h1>
              <p className="text-[10px] font-mono text-[#58a6ff] uppercase tracking-widest">{domain} • Hypothetical Narrative</p>
            </div>
          </div>
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-[#161b22] hover:bg-[#21262d] disabled:opacity-50 border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Regenerate
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {loading && <LoadingState tagline={TAGLINES[tagIdx]} />}
        
        {error && !loading && (
          <div className="max-w-md mx-auto bg-red-500/5 border border-red-500/20 rounded-[2rem] p-8 text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" strokeWidth={1.5} />
            <div>
              <p className="text-white font-bold uppercase text-xs tracking-widest">Simulation Failed</p>
              <p className="text-[#8b949e] text-xs mt-2 leading-relaxed">{error}</p>
            </div>
            <button
              onClick={run}
              className="w-full py-3 bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-white rounded-2xl text-xs font-bold uppercase"
            >
              Retry Analysis
            </button>
          </div>
        )}

        {steps && !loading && !error && (
          <div className="space-y-12">
            <div className="space-y-4 border-l-4 border-[#21262d] pl-8 py-2">
              <h2 className="text-2xl font-bold text-white tracking-tight">Executive Summary</h2>
              <p className="text-[#8b949e] text-sm leading-relaxed max-w-2xl">
                Based on the discovered attack surface for <span className="text-[#79c0ff] font-mono">{domain}</span>, we have modeled a multi-stage attack narrative. 
                This report chains isolated vulnerabilities into a prioritized kill chain to demonstrate the potential path an adversary might take.
              </p>
            </div>

            {steps.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center gap-6 border-b border-t border-[#21262d]">
                <Shield className="w-12 h-12 text-[#3fb950] opacity-20" strokeWidth={1} />
                <p className="text-center text-[#484f58] text-xs font-bold uppercase tracking-widest">No exploitable chains detected</p>
              </div>
            ) : (
              <Timeline steps={steps} />
            )}

            <div className="pt-12 border-t border-[#21262d]">
              <div className="bg-[#161b22] rounded-3xl p-6 border border-[#21262d] flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-blue-500/5 border border-blue-500/10">
                    <Shield className="w-6 h-6 text-[#58a6ff]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-tight">Mitigation Strategy</h3>
                    <p className="text-xs text-[#8b949e] mt-0.5">View AI-generated fixes for these vectors</p>
                  </div>
                </div>
                <button 
                  onClick={() => navigate(`/dashboard/${scanId}`)}
                  className="flex items-center gap-2 text-xs font-bold text-[#58a6ff] hover:text-white transition-colors group"
                >
                  Return to Dashboard
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function LoadingState({ tagline }) {
  return (
    <div className="flex flex-col items-center py-24 gap-6">
      <div className="relative">
        <div className="w-16 h-16 border-2 border-red-500/20 border-t-red-500 rounded-full animate-spin shadow-2xl shadow-red-500/10" />
        <Skull className="w-6 h-6 text-red-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
      </div>
      <div className="text-center space-y-2">
        <p className="text-white text-xs font-bold uppercase tracking-[0.3em] animate-pulse">Running Simulation</p>
        <p key={tagline} className="text-[#8b949e] text-xs font-mono italic fade-in tracking-tight">{tagline}</p>
      </div>
    </div>
  )
}

function Timeline({ steps }) {
  return (
    <div className="relative px-2">
      <div className="absolute left-[23px] top-4 bottom-4 w-1 bg-gradient-to-b from-[#21262d] via-red-900/20 to-[#21262d]" />

      <div className="space-y-12">
        {steps.map((step, i) => {
          const sev = SEVERITY_COLORS[step.severity] ?? '#8b949e'
          const PhaseIcon = PHASE_ICONS[step.phase] ?? Search
          return (
            <div
              key={i}
              className="relative pl-14 fade-in"
              style={{ animationDelay: `${i * 0.18}s`, opacity: 0 }}
            >
              {/* Timeline Node */}
              <div
                className="absolute left-0 top-0 w-12 h-12 rounded-2xl border-2 flex items-center justify-center bg-[#0d1117] transition-all group shadow-xl"
                style={{ borderColor: `${sev}40` }}
              >
                <div className="absolute inset-0 rounded-[14px] bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <PhaseIcon className="w-5 h-5" style={{ color: sev }} />
                <div 
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full border border-black flex items-center justify-center text-[8px] font-bold text-white shadow-lg"
                  style={{ backgroundColor: sev }}
                >
                  {i + 1}
                </div>
              </div>

              {/* Data Card */}
              <div className="space-y-4 group">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: sev }}>
                    {step.phase || 'N/A'}
                  </span>
                  <div className="h-px w-8 bg-[#21262d]" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#484f58]">
                    Severity: {step.severity}
                  </span>
                </div>

                <div className="bg-[#161b22]/50 border border-[#21262d] rounded-3xl p-6 transition-all group-hover:border-[#30363d] group-hover:bg-[#161b22] group-hover:shadow-2xl">
                  <h3 className="text-white font-bold text-lg leading-tight mb-2 tracking-tight group-hover:text-[#58a6ff] transition-colors">
                    {step.action}
                  </h3>

                  {step.target && (
                    <div className="flex items-start gap-2 mb-4">
                       <span className="text-[#a371f7] font-bold text-xs mt-0.5">↳</span>
                       <code className="bg-[#0d1117] px-2 py-0.5 rounded text-[#79c0ff] text-[11px] font-mono border border-white/5 break-all">
                        {step.target}
                       </code>
                    </div>
                  )}

                  <p className="text-[#8b949e] text-sm leading-relaxed mb-6 font-medium">
                    {step.rationale}
                  </p>

                  {step.findings_used?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-5 border-t border-white/5">
                      <p className="w-full text-[9px] font-bold uppercase text-[#484f58] tracking-widest mb-1">Evidentiary Findings:</p>
                      {step.findings_used.map((f, j) => (
                        <span key={j} className="text-[10px] font-mono bg-[#0d1117] text-[#58a6ff] px-3 py-1 rounded-full border border-blue-500/10 transition-all hover:bg-blue-500/10">
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
