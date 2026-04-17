import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import ForceGraph2D from 'react-force-graph-2d'
import { ArrowLeft, Share2, ZoomIn, ZoomOut, Maximize2, Activity, Database, Globe, ShieldAlert, AlertTriangle, ShieldCheck } from 'lucide-react'
import { getResults } from '../lib/api'
import { buildGraph } from '../lib/buildGraph'
import NodeDetailPanel from '../components/NodeDetailPanel'

const LEGEND = [
  { color: '#58a6ff', label: 'Domain', icon: Globe },
  { color: '#f85149', label: 'Critical', icon: ShieldAlert },
  { color: '#d29922', label: 'Risk', icon: AlertTriangle },
  { color: '#3fb950', label: 'Secure', icon: ShieldCheck },
  { color: '#8b949e', label: 'Endpoint', icon: Database },
  { color: '#a371f7', label: 'Service', icon: Activity },
]

export default function GraphView() {
  const { scanId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const fgRef = useRef(null)
  const containerRef = useRef(null)

  const [scan, setScan] = useState(location.state?.scanData ?? null)
  const [error, setError] = useState('')
  const [selectedNode, setSelectedNode] = useState(null)
  const [size, setSize] = useState({ width: 800, height: 600 })

  useEffect(() => {
    if (scan) return
    getResults(scanId).then(setScan).catch((e) => setError(e.message))
  }, [scanId, scan])

  useEffect(() => {
    const update = () => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      setSize({ width: rect.width, height: rect.height })
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  const graph = useMemo(() => buildGraph(scan), [scan])

  if (error) return <FallbackMessage error>{error}</FallbackMessage>
  if (!scan) return <FallbackMessage loading>Decoding Graph Telemetry…</FallbackMessage>
  if (!graph.nodes.length) return <FallbackMessage>No observable data points.</FallbackMessage>

  const handleZoom = (boost) => {
    if (!fgRef.current) return
    const current = fgRef.current.zoom()
    fgRef.current.zoom(current * boost, 400)
  }

  return (
    <div className="relative h-[calc(100vh-49px)] w-full bg-[#0d1117] overflow-hidden select-none">
      {/* HUD: Top Bar */}
      <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <button
            onClick={() => navigate(`/dashboard/${scanId}`, { state: { scanData: scan } })}
            className="group flex items-center gap-2 px-4 py-2.5 bg-[#161b22]/80 hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-2xl text-xs font-bold uppercase tracking-[0.2em] transition-all backdrop-blur-xl"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            Exit View
          </button>
          <div className="h-10 px-5 flex items-center bg-[#161b22]/80 border border-[#30363d] rounded-2xl text-xs font-bold font-mono text-white backdrop-blur-xl">
            <span className="text-[#58a6ff] mr-3 font-bold uppercase tracking-widest text-[10px]">Target:</span>
            {scan.domain}
          </div>
        </div>

        <div className="flex items-center gap-3 pointer-events-auto">
          <div className="px-4 py-2.5 bg-[#161b22]/80 border border-[#30363d] rounded-2xl text-[10px] font-bold text-[#484f58] uppercase tracking-[0.2em] backdrop-blur-xl">
            <span className="text-white">{graph.nodes.length}</span> Nodes • <span className="text-white">{graph.links.length}</span> Edges
          </div>
          <button className="p-2.5 bg-[#161b22]/80 hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-2xl transition-all backdrop-blur-xl">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* HUD: Zoom Controls */}
      <div className="absolute top-[50%] -translate-y-1/2 right-6 z-20 flex flex-col gap-2">
        <button onClick={() => handleZoom(1.5)} className="p-3 bg-[#161b22]/80 hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl transition-all backdrop-blur-md">
          <ZoomIn className="w-4 h-4" />
        </button>
        <button onClick={() => handleZoom(0.7)} className="p-3 bg-[#161b22]/80 hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl transition-all backdrop-blur-md">
          <ZoomOut className="w-4 h-4" />
        </button>
        <button onClick={() => fgRef.current?.zoomToFit(400, 50)} className="p-3 bg-[#161b22]/80 hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl transition-all backdrop-blur-md">
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* HUD: Legend */}
      <div className="absolute bottom-6 left-6 z-20 bg-[#161b22]/80 border border-[#30363d] rounded-[2rem] p-6 backdrop-blur-xl w-64 shadow-2xl">
        <p className="text-[#8b949e] text-[10px] uppercase font-bold tracking-[0.3em] mb-4 border-b border-[#30363d] pb-2">Telemetry Legend</p>
        <div className="space-y-3">
          {LEGEND.map((l) => (
            <div key={l.label} className="flex items-center justify-between group cursor-default">
              <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full ring-4 ring-white/5" style={{ background: l.color }} />
                <span className="text-[#8b949e] group-hover:text-white text-[11px] font-bold uppercase tracking-widest transition-colors">{l.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Graph Engine */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing">
        <ForceGraph2D
          ref={fgRef}
          graphData={graph}
          width={size.width}
          height={size.height}
          backgroundColor="#0d1117"
          nodeRelSize={7}
          nodeVal={(n) => n.val ?? 4}
          linkColor={() => 'rgba(48, 54, 61, 0.4)'}
          linkWidth={1.5}
          linkDirectionalParticles={1}
          linkDirectionalParticleSpeed={() => 0.005}
          linkDirectionalParticleWidth={2}
          linkDirectionalParticleColor={() => '#58a6ff'}
          cooldownTicks={150}
          d3VelocityDecay={0.2}
          warmupTicks={60}
          nodeCanvasObjectMode={() => 'after'}
          nodeCanvasObject={(node, ctx, scale) => {
            const label = node.label
            const fontSize = Math.max(12 / scale, 4)
            ctx.font = `bold ${fontSize}px "JetBrains Mono", "Fira Code", monospace`
            const radius = Math.sqrt(node.val ?? 4) * 1.8
            
            // Draw ring if high risk
            if (node.color === '#f85149') {
              ctx.beginPath()
              ctx.arc(node.x, node.y, radius + 2, 0, 2 * Math.PI)
              ctx.strokeStyle = 'rgba(248, 81, 73, 0.3)'
              ctx.lineWidth = 2 / scale
              ctx.stroke()
            }

            if (scale < 1.4 && node.type === 'service') return
            
            ctx.textAlign = 'center'
            ctx.textBaseline = 'top'
            ctx.fillStyle = 'rgba(230, 237, 243, 0.8)'
            ctx.fillText(label, node.x, node.y + radius + 3)
          }}
          onNodeClick={(node) => {
            setSelectedNode(node)
            if (fgRef.current) {
              fgRef.current.centerAt(node.x, node.y, 800)
              fgRef.current.zoom(2.2, 800)
            }
          }}
          onBackgroundClick={() => setSelectedNode(null)}
        />
      </div>

      <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
    </div>
  )
}

function FallbackMessage({ children, loading, error }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-49px)] bg-[#0d1117] gap-6 text-center px-6">
      <div className={`p-6 rounded-full ${error ? 'bg-red-500/10' : 'bg-blue-500/10'} border border-white/5 shadow-2xl animate-pulse`}>
         {loading ? <div className="w-12 h-12 border-4 border-[#58a6ff]/20 border-t-[#58a6ff] rounded-full animate-spin" /> : <Activity className={`w-12 h-12 ${error ? 'text-red-500' : 'text-[#58a6ff]'}`} />}
      </div>
      <div className="space-y-2">
        <h2 className="text-white font-bold tracking-[0.2em] uppercase text-sm">{error ? 'Telemetry Failure' : 'Initializing System'}</h2>
        <p className="text-[#8b949e] font-mono text-xs italic">{children}</p>
      </div>
    </div>
  )
}
