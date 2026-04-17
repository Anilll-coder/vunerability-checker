import { X, Globe, Server, Network as NetworkIcon, Shield, Database, Cpu, Activity, AlertCircle } from 'lucide-react'
import RiskBadge from './RiskBadge'

const TYPE_META = {
  domain: { icon: Globe, label: 'Asset Root', color: 'text-[#58a6ff]', bg: 'bg-[#58a6ff]/10' },
  subdomain: { icon: NetworkIcon, label: 'Endpoint', color: 'text-[#79c0ff]', bg: 'bg-[#79c0ff]/10' },
  ip: { icon: Server, label: 'Interface', color: 'text-[#8b949e]', bg: 'bg-[#8b949e]/10' },
  service: { icon: Shield, label: 'Active Port', color: 'text-[#a371f7]', bg: 'bg-[#a371f7]/10' },
}

export default function NodeDetailPanel({ node, onClose }) {
  const open = Boolean(node)
  const meta = node ? TYPE_META[node.type] ?? TYPE_META.subdomain : TYPE_META.domain
  const Icon = meta.icon

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" onClick={onClose} />}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-lg bg-[#0d1117] border-l border-[#30363d] z-50 overflow-y-auto transition-transform duration-500 ease-in-out shadow-[0_0_80px_rgba(0,0,0,0.8)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {node && (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-[#21262d]">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${meta.bg} border border-white/5 shadow-lg`}>
                  <Icon className={`w-6 h-6 ${meta.color}`} />
                </div>
                <div>
                  <h2 className="text-white font-bold text-sm uppercase tracking-[0.2em]">{meta.label}</h2>
                  <p className="text-[10px] text-[#484f58] font-bold uppercase tracking-[0.1em] mt-1">Telemetry Record</p>
                </div>
              </div>
              <button 
                onClick={onClose} 
                className="p-3 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-2xl transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-8">
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-[#484f58] uppercase tracking-[0.3em] font-mono">Canonical ID</p>
                <p className="font-mono text-[#e6edf3] text-lg font-bold break-all leading-relaxed">
                  {node.fullLabel ?? node.label}
                </p>
              </div>

              {node.type === 'subdomain' && <SubdomainBody data={node.raw} />}
              {node.type === 'ip' && <IpBody data={node.raw} />}
              {node.type === 'service' && <ServiceBody data={node.raw} />}
              {node.type === 'domain' && <DomainBody data={node.raw} />}

              <div className="pt-10 border-t border-[#21262d] flex flex-col items-center gap-3">
                 <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#161b22] border border-[#21262d]">
                    <Activity className="w-3 h-3 text-[#58a6ff] animate-pulse" />
                    <span className="text-[9px] font-bold text-[#8b949e] uppercase tracking-widest">Active Intelligence Feed</span>
                 </div>
                 <p className="text-[10px] text-[#484f58] font-bold uppercase tracking-[0.4em]">ExposureIQ • Mission Control</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function Section({ label, icon: SectionIcon, children }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {SectionIcon && <SectionIcon className="w-3.5 h-3.5 text-[#484f58]" />}
        <p className="text-[#8b949e] text-[11px] uppercase tracking-[0.2em] font-bold">{label}</p>
      </div>
      <div className="bg-[#161b22]/40 border border-[#21262d] rounded-2xl p-4 transition-all hover:bg-[#161b22] group">
        {children}
      </div>
    </div>
  )
}

function SubdomainBody({ data }) {
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <Section label="Risk Profile" icon={Shield}>
        <div className="flex items-center gap-3">
          <RiskBadge score={data.risk?.score ?? 'Low'} />
          <span className="text-xs text-[#8b949e] font-medium tracking-tight">Evaluated via heuristic analysis</span>
        </div>
      </Section>

      {data.risk?.reasons?.length > 0 && (
        <Section label="Critical Findings" icon={AlertCircle}>
          <ul className="space-y-2.5">
            {data.risk.reasons.map((r, i) => (
              <li key={i} className="text-sm text-[#e6edf3] flex gap-3 group-hover:text-white transition-colors">
                <span className="text-[#f85149] shrink-0 mt-1">•</span>
                <span className="leading-relaxed font-medium">{r}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.ips?.length > 0 && (
        <Section label="Network Interfaces" icon={Database}>
          <div className="space-y-2">
            {data.ips.map((ip) => (
              <p key={ip} className="font-mono text-[#79c0ff] text-xs flex items-center justify-between">
                <span>{ip}</span>
                <span className="text-[9px] text-[#484f58] font-bold uppercase tracking-widest pl-2">IPv4 Resolve</span>
              </p>
            ))}
          </div>
        </Section>
      )}

      {data.ports?.length > 0 && (
        <Section label="Service Exposure" icon={Cpu}>
          <div className="flex flex-wrap gap-2">
            {data.ports.map((p) => (
              <span key={p} className="text-[10px] font-bold font-mono bg-[#0d1117] text-[#e6edf3] px-3 py-1.5 rounded-xl border border-white/5 transition-all hover:border-[#a371f7]/40 shadow-sm">
                PORT {p}
              </span>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function IpBody({ data }) {
  const s = data.shodan
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      {s?.org && <Section label="Intelligence" icon={Globe}><p className="text-[#e6edf3] text-sm font-medium">{s.org}</p></Section>}
      {s?.os && <Section label="Stack Profile" icon={Cpu}><p className="text-[#79c0ff] text-sm font-bold font-mono">{s.os}</p></Section>}
      
      {s?.hostnames?.length > 0 && (
        <Section label="Linked Hostnames" icon={NetworkIcon}>
          <div className="space-y-2">
            {s.hostnames.map((h) => (
              <p key={h} className="font-mono text-[#8b949e] text-xs break-all leading-normal selection:bg-blue-500/20">{h}</p>
            ))}
          </div>
        </Section>
      )}
      
      {s?.ports?.length > 0 && (
        <Section label="Observed Ports" icon={Shield}>
          <div className="flex flex-wrap gap-2">
            {s.ports.map((p) => (
              <span key={p} className="text-[10px] font-bold font-mono bg-[#0d1117] text-[#e6edf3] px-3 py-1.5 rounded-xl border border-white/5">{p}</span>
            ))}
          </div>
        </Section>
      )}
      {!s && (
        <div className="p-8 border border-dashed border-[#21262d] rounded-[2rem] text-center space-y-3">
          <Activity className="w-8 h-8 text-[#484f58] mx-auto opacity-20" />
          <p className="text-[#484f58] text-[10px] font-bold uppercase tracking-widest">No Third-Party Intelligence Found</p>
        </div>
      )}
    </div>
  )
}

function ServiceBody({ data }) {
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <Section label="Connection Protocol" icon={Shield}>
        <p className="font-mono text-white text-3xl font-bold tracking-tighter">{data.port}</p>
      </Section>

      {data.dangerous && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex gap-4 items-center">
          <AlertCircle className="w-6 h-6 text-red-500 shrink-0" strokeWidth={2.5} />
          <p className="text-white text-xs font-bold leading-normal">
            SENSITIVE EXPOSURE: This port should be restricted to private subnets immediately.
          </p>
        </div>
      )}

      {data.service?.product && (
        <Section label="Identity Profile" icon={Cpu}>
          <div className="flex items-center gap-3">
            <p className="text-[#79c0ff] text-base font-bold tracking-tight">
              {data.service.product}
            </p>
            {data.service.version && (
              <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded-lg text-xs font-bold text-[#8b949e]">v{data.service.version}</span>
            )}
          </div>
        </Section>
      )}

      {data.service?.banner && (
        <Section label="System Banner" icon={Terminal}>
          <div className="bg-[#0d1117] border border-white/5 rounded-2xl p-4 mt-2">
            <pre className="font-mono text-[10px] text-[#8b949e] overflow-x-auto whitespace-pre-wrap break-all leading-6 scrollbar-hide">
              {data.service.banner}
            </pre>
          </div>
        </Section>
      )}
    </div>
  )
}

function DomainBody({ data }) {
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <div className="grid grid-cols-2 gap-4">
        <Section label="Footprint Size" icon={Globe}>
          <p className="text-white text-3xl font-bold font-mono tracking-tighter">{data.totalAssets ?? '0'}</p>
        </Section>
        <Section label="Compromise Data" icon={ShieldAlert}>
          <p className="text-[#a371f7] text-3xl font-bold font-mono tracking-tighter">{data.breaches ?? '0'}</p>
        </Section>
      </div>
       <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-3xl">
          <p className="text-[10px] text-[#58a6ff] font-bold uppercase tracking-widest mb-2">Observation Strategy</p>
          <p className="text-[#8b949e] text-xs leading-relaxed font-medium">Aggregated data from DNS harvesting, OSINT records, and global breach repositories.</p>
       </div>
    </div>
  )
}
