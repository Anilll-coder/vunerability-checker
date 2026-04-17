import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, Trash2, Power, PowerOff, ArrowLeft, Loader2, Clock, Globe, AlertCircle } from 'lucide-react'
import { getSchedules, patchSchedule, deleteSchedule } from '../lib/api'
import { useAuth } from '../lib/AuthContext'

export default function Schedules() {
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    loadSchedules()
  }, [user])

  const loadSchedules = async () => {
    setLoading(true)
    try {
      const data = await getSchedules(user.email)
      setSchedules(data)
    } catch (err) {
      setError('Failed to load schedules. Please try again later.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const toggleSchedule = async (id, currentEnabled) => {
    try {
      const updated = await patchSchedule(id, { enabled: !currentEnabled })
      setSchedules(prev => prev.map(s => s._id === id ? updated : s))
    } catch (err) {
      alert('Failed to update schedule.')
    }
  }

  const removeSchedule = async (id) => {
    if (!confirm('Are you sure you want to delete this scheduled scan?')) return
    try {
      await deleteSchedule(id)
      setSchedules(prev => prev.filter(s => s._id !== id))
    } catch (err) {
      alert('Failed to delete schedule.')
    }
  }

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#0d1117] px-6 py-12 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <button
          onClick={() => navigate('/home')}
          className="flex items-center gap-2 text-[#8b949e] hover:text-white transition-colors mb-8 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-semibold uppercase tracking-widest">Back to Console</span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <CalendarClock className="w-8 h-8 text-[#a371f7]" />
              Scheduled Scans
            </h1>
            <p className="text-[#8b949e] mt-2">Manage your recurring attack surface assessments.</p>
          </div>
          <div className="px-4 py-2 bg-[#161b22] border border-[#30363d] rounded-xl text-xs font-bold text-[#8b949e] uppercase tracking-widest">
            {schedules.length} Active Automation{schedules.length !== 1 ? 's' : ''}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-10 h-10 text-[#58a6ff] animate-spin" />
            <p className="text-[#8b949e] font-medium animate-pulse">Loading scheduled workflows...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-[#3d1a1a]/40 border border-[#f85149]/30 text-[#f85149] flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : schedules.length === 0 ? (
          <div className="text-center py-24 px-6 rounded-[2.5rem] border border-dashed border-[#30363d] bg-[#161b22]/20">
            <div className="w-16 h-16 bg-[#161b22] border border-[#30363d] rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Clock className="w-8 h-8 text-[#484f58]" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">No active schedules</h3>
            <p className="text-[#8b949e] max-w-md mx-auto mb-8">
              You haven't scheduled any recurring scans yet. Start a scan from the home page and toggle "Schedule weekly rescan" to automate your security audits.
            </p>
            <button
              onClick={() => navigate('/home')}
              className="px-6 py-3 bg-[#58a6ff] hover:bg-[#79c0ff] text-[#0d1117] font-bold rounded-xl text-sm transition-all shadow-lg shadow-blue-500/10"
            >
              Back to Home
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {schedules.map(s => (
              <div
                key={s._id}
                className={`group relative overflow-hidden rounded-[2rem] border transition-all duration-300 ${
                  s.enabled
                    ? 'bg-[#161b22]/40 border-[#30363d] hover:border-[#58a6ff]/50'
                    : 'bg-[#0d1117] border-[#21262d] opacity-80'
                }`}
              >
                <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      s.enabled ? 'bg-blue-500/10 text-[#58a6ff]' : 'bg-[#161b22] text-[#484f58]'
                    }`}>
                      <Globe className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-white font-mono tracking-tight">{s.domain}</h4>
                      <div className="flex flex-wrap items-center gap-4 mt-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-[#8b949e] uppercase tracking-widest">
                          <CalendarClock className="w-3.5 h-3.5 text-[#a371f7]" />
                          {s.frequency}
                        </span>
                        {s.lastRunAt && (
                          <span className="flex items-center gap-1.5 text-xs font-medium text-[#484f58]">
                            Last run: {new Date(s.lastRunAt).toLocaleDateString()}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5 text-xs font-medium text-[#58a6ff]">
                          Next run: {new Date(s.nextRunAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleSchedule(s._id, s.enabled)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                        s.enabled
                          ? 'bg-[#238636]/10 text-[#3fb950] border border-[#238636]/30 hover:bg-[#238636]/20'
                          : 'bg-[#30363d]/50 text-[#8b949e] border border-[#30363d] hover:bg-[#30363d]'
                      }`}
                    >
                      {s.enabled ? (
                        <><Power className="w-3.5 h-3.5" /> Active</>
                      ) : (
                        <><PowerOff className="w-3.5 h-3.5" /> Paused</>
                      )}
                    </button>
                    <button
                      onClick={() => removeSchedule(s._id)}
                      className="p-2.5 text-[#484f58] hover:text-[#f85149] hover:bg-[#f85149]/10 rounded-xl transition-all"
                      title="Delete Schedule"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                {s.enabled && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#58a6ff] to-[#a371f7]" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
