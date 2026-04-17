import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { ArrowLeft, Sparkles, Globe, AlertTriangle, ShieldAlert, Database, Download, Network, Skull, Activity, ExternalLink, ShieldCheck } from 'lucide-react'
import RiskBadge from '../components/RiskBadge'
import AISuggestions from '../components/AISuggestions'
import ReportExporter from '../components/ReportExporter'
import { getPortColors } from '../lib/portServices'
import { saveToHistory } from '../lib/history'
import { getResults, postSuggest } from '../lib/api'
import { useAuth } from '../lib/AuthContext'

const RISK_COLORS = { High: '#f85149', Medium: '#d29922', Low: '#3fb950' }

const SUMMARY_CARDS = (r) => [
  { label: 'Total Assets',   value: r.resolvedSubdomains ?? 0,     color: 'text-[#58a6ff]',  icon: Globe, bg: 'bg-[#58a6ff]/5' },
  { label: 'High Risk',      value: r.riskCounts?.High ?? 0,       color: 'text-[#f85149]',  icon: ShieldAlert, bg: 'bg-[#f85149]/5' },
  { label: 'Medium Risk',    value: r.riskCounts?.Medium ?? 0,     color: 'text-[#d29922]',  icon: AlertTriangle, bg: 'bg-[#d29922]/5' },
  { label: 'Breaches Found', value: r.hibp?.breachCount ?? '—',    color: 'text-[#a371f7]',  icon: Database, bg: 'bg-[#a371f7]/5' },
]

export default function Dashboard() {
  const { scanId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const { user } = useAuth()
  const [scan, setScan] = useState(location.state?.scanData ?? null)
  const [fetchError, setFetchError] = useState('')
  const [aiOpen, setAiOpen] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [suggestions, setSuggestions] = useState(null)
  const [aiError, setAiError] = useState('')

  useEffect(() => {
    if (scan) {
      if (scan.status === 'complete' && scanId !== 'demo' && !user) {
        saveToHistory({
          scanId,
          domain: scan.domain,
          completedAt: scan.completedAt ?? new Date().toISOString(),
          riskCounts: scan.results?.riskCounts ?? {},
        })
      }
      return
    }
    getResults(scanId)
      .then(data => {
        setScan(data)
        if (data.status === 'complete' && !user) {
          saveToHistory({
            scanId,
            domain: data.domain,
            completedAt: data.completedAt ?? new Date().toISOString(),
            riskCounts: data.results?.riskCounts ?? {},
          })
        }
      })
      .catch(() => setFetchError('Scan not found or server unavailable'))
  }, [scanId, scan, user])

  const getAiFixes = async () => {
    setAiOpen(true)
    setAiLoading(true)
    setAiError('')
    setSuggestions(null)

    const highRisk = (scan?.results?.subdomains ?? []).filter(s => s.risk?.score === 'High')
    try {
      const data = await postSuggest(highRisk)
      setSuggestions(data.suggestions)
    } catch (err) {
      setAiError(err.message)
    } finally {
      setAiLoading(false)
    }
  }

  if (fetchError) return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-49px)] gap-6 p-4">
      <div className="p-4 rounded-full bg-red-500/10 border border-red-500/20">
        <AlertTriangle className="w-12 h-12 text-red-500" />
      </div>
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Result Not Available</h2>
        <p className="text-[#8b949e]">{fetchError}</p>
      </div>
      <button 
        onClick={() => navigate('/home')} 
        className="px-6 py-3 rounded-full bg-[#161b22] border border-[#30363d] text-[#58a6ff] hover:text-white transition-all flex items-center gap-2 font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        Return to Console
      </button>
    </div>
  )

  if (!scan) return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-49px)] gap-4">
      <div className="w-12 h-12 border-4 border-[#58a6ff]/20 border-t-[#58a6ff] rounded-full animate-spin" />
      <p className="text-[#8b949e] font-medium tracking-widest uppercase text-[10px] animate-pulse">Loading Mission Data</p>
    </div>
  )

  const r = scan.results ?? {}
  const subdomains = r.subdomains ?? []
  const riskCounts = r.riskCounts ?? { High: 0, Medium: 0, Low: 0 }
  const highRiskItems = subdomains.filter(s => s.risk?.score === 'High')

  const chartData = Object.entries(riskCounts)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value, color: RISK_COLORS[name] }))

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      {/* Dynamic Header */}
      <div className="border-b border-[#21262d] bg-[#0d1117]/80 backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/home')}
            className="p-2 rounded-xl bg-[#161b22] border border-[#30363d] text-[#8b949e] hover:text-white transition-all"
            title="Return to console"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white font-mono tracking-tight">{scan.domain}</h1>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] font-bold text-[#58a6ff] uppercase tracking-widest">
                Audit Result
              </span>
            </div>
            {scan.completedAt && (
              <p className="text-[#484f58] text-[10px] font-bold uppercase tracking-widest mt-1">
                Captured {new Date(scan.completedAt).toLocaleString()}
                {scanId === 'demo' && <span className="ml-2 text-[#d29922]">• DEMO MODE</span>}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {[
            { label: 'Graph', icon: Network, path: `/graph/${scanId}` },
            { label: 'Kill Chain', icon: Skull, path: `/killchain/${scanId}` },
          ].map(btn => (
            <button
              key={btn.label}
              onClick={() => navigate(btn.path, { state: { scanData: scan } })}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
            >
              <btn.icon className="w-4 h-4" />
              <span>{btn.label}</span>
            </button>
          ))}

          {/* PDF Report Export */}
          <ReportExporter scan={scan} />

          {/* Raw JSON download as secondary */}
          <button
            onClick={() => {
              const blob = new Blob([JSON.stringify(scan, null, 2)], { type: 'application/json' })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(blob)
              a.download = `exposureiq-${scan.domain}.json`
              a.click()
              URL.revokeObjectURL(a.href)
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
            title="Export raw JSON"
          >
            <Download className="w-4 h-4" />
          </button>

          {highRiskItems.length > 0 && (
            <button
              onClick={getAiFixes}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#2d1f4e] to-[#1a1033] hover:from-[#3d2b6e] hover:to-[#251846] border border-[#a371f7]/40 text-[#a371f7] hover:text-[#c084fc] rounded-xl text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-purple-500/5 animate-pulse"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Fixes</span>
              <span className="ml-1 bg-[#f85149]/20 text-[#f85149] text-[10px] px-1.5 py-0.5 rounded-lg border border-[#f85149]/20">
                {highRiskItems.length}
              </span>
            </button>
          )}
        </div>
      </div>

      <main className="max-w-[1600px] mx-auto p-6 space-y-6">
        {/* Intelligence Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {SUMMARY_CARDS(r).map(({ label, value, color, icon: Icon, bg }, i) => (
            <div
              key={label}
              className={`relative overflow-hidden group border border-[#21262d] bg-[#161b22]/40 rounded-2xl p-5 fade-in transition-all hover:border-[#30363d]`}
              style={{ animationDelay: `${i * 0.07}s` }}
            >
              <div className={`absolute -right-4 -bottom-4 opacity-5 transition-transform group-hover:scale-110`}>
                <Icon className={`w-24 h-24 ${color}`} />
              </div>
              <div className="relative z-10 space-y-3">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${bg} border border-white/5`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <p className="text-[#8b949e] text-[10px] font-bold uppercase tracking-[0.2em]">{label}</p>
                </div>
                <p className={`text-4xl font-bold font-mono tracking-tighter ${color}`}>{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Risk Analytics Area */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-[#161b22]/40 border border-[#21262d] rounded-3xl p-6 fade-in" style={{ animationDelay: '0.32s' }}>
              <div className="flex items-center gap-2 mb-8">
                <Activity className="w-4 h-4 text-[#58a6ff]" />
                <p className="text-white text-xs font-bold uppercase tracking-[0.2em]">Risk Analytics</p>
              </div>
              
              {chartData.length > 0 ? (
                <div className="relative h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={80}
                        outerRadius={105}
                        paddingAngle={5}
                        strokeWidth={0}
                      >
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 12, fontSize: 12, padding: '12px' }}
                        itemStyle={{ color: '#e6edf3' }}
                        cursor={{ fill: 'transparent' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-3xl font-bold text-white font-mono">{r.resolvedSubdomains}</p>
                    <p className="text-[10px] text-[#484f58] font-bold uppercase">Targets</p>
                  </div>
                </div>
              ) : (
                <div className="h-[280px] flex items-center justify-center border border-dashed border-[#30363d] rounded-2xl text-[#484f58] text-xs font-bold uppercase tracking-widest">
                  No Telemetry Available
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-4">
                {chartData.map(c => (
                  <div key={c.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="text-[10px] font-bold text-[#8b949e] uppercase tracking-widest">{c.name}</span>
                    <span className="text-[10px] font-mono text-white">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {highRiskItems.length > 0 && (
              <div className="bg-[#1a0f0f]/40 border border-[#f85149]/20 rounded-3xl p-6 fade-in" style={{ animationDelay: '0.4s' }}>
                <div className="flex items-center gap-2 mb-4">
                  <ShieldAlert className="w-4 h-4 text-[#f85149]" />
                  <p className="text-[#f85149] text-xs font-bold uppercase tracking-[0.2em]">Prioritized Findings</p>
                </div>
                <div className="space-y-3">
                  {highRiskItems.slice(0, 5).map(s => (
                    <div key={s.subdomain} className="p-3 rounded-xl bg-black/20 border border-white/5 group hover:border-[#f85149]/20 transition-all">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[#79c0ff] text-[11px] truncate pr-2" title={s.subdomain}>{s.subdomain}</span>
                        <ExternalLink className="w-3 h-3 text-[#484f58] group-hover:text-white transition-colors" />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {s.risk.reasons.map((reason, i) => (
                          <span key={i} className="text-[9px] font-bold text-[#f85149]/80 uppercase bg-[#f85149]/10 px-1.5 py-0.5 rounded border border-[#f85149]/10">
                            {reason}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {highRiskItems.length > 5 && (
                    <p className="text-center text-[10px] text-[#484f58] font-bold uppercase pt-2">+{highRiskItems.length - 5} more critical assets</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Detailed Inventory Area */}
          <div className="lg:col-span-8 bg-[#161b22]/40 border border-[#21262d] rounded-3xl overflow-hidden fade-in shadow-2xl" style={{ animationDelay: '0.5s' }}>
            <div className="px-6 py-4 border-b border-[#21262d] flex items-center justify-between bg-[#161b22]/20">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#58a6ff]" />
                <p className="text-white text-xs font-bold uppercase tracking-[0.2em]">Inventory</p>
              </div>
              <span className="text-[10px] font-mono font-bold text-[#484f58] uppercase tracking-widest">{subdomains.length} Identified Assets</span>
            </div>

            <div className="overflow-auto max-h-[600px] custom-scrollbar">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#1c2128] sticky top-0 z-10">
                    {['Asset Endpoint', 'Interface', 'Services', 'Assessment'].map(col => (
                      <th key={col} className="px-6 py-4 text-left text-[#8b949e] text-[10px] font-bold uppercase tracking-widest border-b border-[#21262d]">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {subdomains.map((s, i) => (
                    <tr
                      key={s.subdomain}
                      className="group hover:bg-[#1c2128]/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {s.risk?.score === 'High' && <div className="w-1.5 h-1.5 rounded-full bg-[#f85149] animate-pulse" />}
                          <span className="font-mono text-[#79c0ff] text-xs font-medium">{s.subdomain}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-[#8b949e] text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-white/80">{s.ips[0] ?? 'N/A'}</span>
                          {s.ips.length > 1 && (
                            <span className="text-[10px] bg-[#21262d] px-1.5 py-0.5 rounded text-[#484f58]">+{s.ips.length - 1}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {s.ports?.length ? s.ports.map((p) => {
                            const info = getPortColors(p)
                            return (
                              <span
                                key={p}
                                className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border ${info.bg} ${info.border} ${info.text}`}
                                title={`Port ${p}: ${info.name}`}
                              >
                                <span className="font-bold">{p}</span>
                                <span className="opacity-70 font-sans font-medium hidden sm:inline">{info.name}</span>
                              </span>
                            )
                          }) : <span className="text-[#484f58] text-[10px]">—</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <RiskBadge score={s.risk?.score ?? 'Low'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subdomains.length === 0 && (
                <div className="py-20 flex flex-col items-center justify-center gap-4">
                  <Globe className="w-12 h-12 text-[#21262d]" />
                  <p className="text-[#484f58] text-xs font-bold uppercase tracking-[0.2em]">Zero Points of Exposure Detected</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <AISuggestions
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        loading={aiLoading}
        suggestions={suggestions}
        error={aiError}
      />
    </div>
  )
}
