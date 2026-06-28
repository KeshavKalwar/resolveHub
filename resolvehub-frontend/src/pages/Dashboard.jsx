import React, { useState, useEffect } from "react"
import API from "../api/axios"
import Navbar from "../components/Navbar"
import MapComponent from "../components/MapComponent"
import { useAuth } from "../context/AuthContext"
import { io } from "socket.io-client"
import { AlertCircle, CheckSquare, Layers, Award, Clock, ShieldAlert, MapPin, BarChart3, RefreshCw } from "lucide-react"

const Dashboard = () => {
  const { user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [mapComplaints, setMapComplaints] = useState([])
  
  const [activeSection, setActiveSection] = useState("dashboard")
  const [filters, setFilters] = useState({ status: "", category: "", search: "" })
  const [selected, setSelected] = useState(null)
  const [triage, setTriage] = useState({ status: "", notes: "" })
  const [assigneeId, setAssigneeId] = useState("")
  const [triageLoading, setTriageLoading] = useState(false)
  const [staff, setStaff] = useState([])

  const loadData = async () => {
    try {
      const { data } = await API.get(`/complaints?status=${filters.status}&category=${filters.category}&search=${filters.search}`)
      setComplaints(data)
      const { data: mapData } = await API.get("/maps/heatmap")
      setMapComplaints(mapData)
      if (user.role !== "citizen") {
        const { data: a } = await API.get("/analytics")
        setAnalytics(a)
        const { data: l } = await API.get("/leaderboard")
        setLeaderboard(l)
      }
    } catch (err) { console.error(err) }
  }

  useEffect(() => {
    loadData()
    if (user.role === "admin") {
      API.get("/auth/staff")
        .then(({ data }) => setStaff(data))
        .catch(err => console.error("Failed to load staff list:", err))
    }
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000")
    socket.on("complaintCreated", (c) => {
      if (user.role === "citizen" && c.citizen?._id !== user._id) return
      if (user.role === "staff") {
        const isAssignedToMe = (c.assignedTo?._id || c.assignedTo) === user._id
        const isMyDepartment = c.category === user.department
        if (!isAssignedToMe && !isMyDepartment) return
      }
      setComplaints(prev => [c, ...prev.filter(x => x._id !== c._id)])
    })
    socket.on("complaintUpdated", (c) => {
      const isAssignedToMe = (c.assignedTo?._id || c.assignedTo) === user._id
      const isMyDepartment = c.category === user.department
      if (user.role === "staff" && !isAssignedToMe && !isMyDepartment) {
        setComplaints(prev => prev.filter(x => x._id !== c._id))
        setSelected(p => p?._id === c._id ? null : p)
      } else {
        setComplaints(prev => prev.map(x => x._id === c._id ? c : x))
        setSelected(p => p?._id === c._id ? c : p)
      }
    })
    return () => socket.disconnect()
  }, [filters, user.role, user._id])

  const handleAction = async (path, body, successMsg) => {
    setTriageLoading(true)
    try {
      const { data } = await API.put(`/complaints/${selected._id}/${path}`, body)
      setSelected(data)
      setTriage(p => ({ ...p, notes: "" }))
      setAssigneeId("")
      loadData()
      alert(successMsg)
    } catch (err) { alert(err.response?.data?.message || "Operation failed") }
    setTriageLoading(false)
  }

  const formatSLA = (date) => {
    if (!date) return "N/A"
    const diff = Math.round((new Date(date) - new Date()) / 36e5)
    return diff < 0 
      ? <span className="text-rose-500 font-extrabold bg-rose-500/10 px-2 py-0.5 rounded text-[10px]">Overdue ({Math.abs(diff)}h)</span> 
      : <span className="text-amber-500 font-extrabold bg-amber-500/10 px-2 py-0.5 rounded text-[10px]">{diff}h left</span>
  }

  const getStatusColor = (s) => {
    const map = { 
      resolved: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20", 
      in_progress: "bg-amber-500/10 text-amber-500 border border-amber-500/20", 
      assigned: "bg-blue-500/10 text-blue-500 border border-blue-500/20" 
    }
    return map[s] || "bg-slate-500/10 text-slate-400 border border-slate-800"
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070b19] dark:text-slate-50 transition-colors duration-300">
      <Navbar activeSection={activeSection} onSectionChange={setActiveSection} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {activeSection === "dashboard" ? (
          <div className="space-y-6">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200/60 dark:border-slate-800/40 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-emerald-400 bg-clip-text text-transparent">Grievance Handling Hub</h1>
            <p className="text-xs text-slate-400 mt-1 capitalize font-medium">Hello, {user.name} • system access role: {user.role}</p>
          </div>
          <div className="flex gap-2.5">
            <button onClick={loadData} className="border border-slate-200/80 bg-white p-2.5 rounded-xl dark:bg-slate-900/40 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors"><RefreshCw className="h-4 w-4" /></button>
            {user.role === "admin" && <button onClick={async () => { const { data } = await API.post("/complaints/escalate-check"); alert(`Escalated ${data.count} items.`); loadData() }} className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/20">Trigger SLA check</button>}
            {user.role === "citizen" && <a href="/create" className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/20">Report Grievance</a>}
          </div>
        </div>

        {/* Analytics row */}
        {user.role !== "citizen" && analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[[Layers, analytics.total, "Total Logged", "text-indigo-500 bg-indigo-500/10"], [CheckSquare, analytics.resolved, "Resolved", "text-emerald-500 bg-emerald-500/10"], [Clock, (analytics.inProgress || 0) + (analytics.assigned || 0) + (analytics.pending || 0), "Active Items", "text-amber-500 bg-amber-500/10"], [ShieldAlert, analytics.overdue, "SLA Overdue", "text-rose-500 bg-rose-500/10"]].map(([IconComponent, val, label, themeClass], i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-850 dark:bg-slate-900/30 flex items-center gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.01)]">
                <div className={`p-3 rounded-xl ${themeClass}`}><IconComponent className="h-5 w-5" /></div>
                <div><div className="text-xl font-bold tracking-tight">{val || 0}</div><div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</div></div>
              </div>
            ))}
          </div>
        )}

        {/* Map & Leaderboard widgets */}
        {user.role !== "citizen" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className={`${user.role === "admin" ? "lg:col-span-8" : "lg:col-span-12"} rounded-2xl border border-slate-200 bg-white p-4 h-[320px] dark:border-slate-850 dark:bg-slate-900/30 flex flex-col shadow-[0_4px_20px_rgba(0,0,0,0.01)]`}>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5"><MapPin className="h-4 w-4 text-indigo-500" /> Geographic Heatmap Insights</h2>
              <div className="flex-1 overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800/50"><MapComponent mode="display" complaints={mapComplaints} /></div>
            </div>

            {user.role === "admin" && (
              <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 h-[320px] dark:border-slate-850 dark:bg-slate-900/30 overflow-y-auto flex flex-col shadow-[0_4px_20px_rgba(0,0,0,0.01)]">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3.5 flex items-center gap-1.5"><Award className="h-4 w-4 text-amber-500" /> Staff Leaderboard</h2>
                <div className="space-y-3 flex-1">
                  {leaderboard.map((item, idx) => (
                    <div key={item._id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 dark:border-slate-850/60">
                      <div className="flex items-center gap-2.5">
                        <span className={`font-bold text-[10px] h-5.5 w-5.5 flex items-center justify-center rounded-lg ${idx === 0 ? "bg-amber-500 text-white shadow-md shadow-amber-500/20" : "bg-slate-100 dark:bg-slate-950 text-slate-500"}`}>{idx + 1}</span>
                        <span className="font-bold text-slate-700 dark:text-slate-200">{item.name}</span>
                      </div>
                      <span className="font-extrabold text-[11px] text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{item.resolvedCount} solved</span>
                    </div>
                  ))}
                  {leaderboard.length === 0 && <div className="text-center text-xs py-14 text-slate-400 font-medium">No logs solved yet.</div>}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3 bg-white p-4 border border-slate-200 rounded-2xl dark:border-slate-850 dark:bg-slate-900/30 shadow-[0_4px_20px_rgba(0,0,0,0.01)]">
          <input type="text" placeholder="Search grievance title..." className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs focus:outline-none dark:border-slate-800 dark:bg-slate-950/40 focus:border-indigo-500" value={filters.search} onChange={e => setFilters(p => ({ ...p, search: e.target.value }))} />
          <div className="flex gap-2">
            <select className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs focus:outline-none dark:border-slate-800 dark:bg-slate-950/40 capitalize" value={filters.status} onChange={e => setFilters(p => ({ ...p, status: e.target.value }))}>
              <option value="">All Status</option>
              {["pending", "assigned", "in_progress", "resolved"].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs focus:outline-none dark:border-slate-800 dark:bg-slate-950/40 capitalize" value={filters.category} onChange={e => setFilters(p => ({ ...p, category: e.target.value }))}>
              <option value="">All Categories</option>
              {["roads", "sanitation", "water", "electricity", "safety"].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Listings and Details Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className={`${selected ? "lg:col-span-7" : "lg:col-span-12"} rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-850 dark:bg-slate-900/30 shadow-[0_4px_20px_rgba(0,0,0,0.01)]`}>
            <div className="divide-y divide-slate-100 dark:divide-slate-850/60 max-h-[500px] overflow-y-auto pr-1">
              {complaints.map(c => (
                <div key={c._id} onClick={() => { setSelected(c); setTriage(p => ({ ...p, status: c.status })) }} className="py-4 flex gap-4 items-center cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-950/40 px-2 rounded-xl transition-all">
                  <img src={c.image.startsWith("http") ? c.image : `http://localhost:5000${c.image}`} alt="" className="h-14 w-14 rounded-xl object-cover bg-slate-100 border border-slate-100 dark:border-slate-800 shrink-0" onError={e => e.target.src = "https://images.unsplash.com/photo-1590086782957-93c06ef217b4?w=100"} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1"><span className={`rounded-lg px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${getStatusColor(c.status)}`}>{c.status}</span><span className="text-[10px] text-slate-400 font-bold capitalize">{c.category}</span></div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-xs truncate leading-snug">{c.title}</h3>
                    <div className="text-[10px] text-slate-400 flex items-center gap-0.5 truncate mt-1"><MapPin className="h-3 w-3 text-indigo-500" />{c.location?.address}</div>
                  </div>
                  <div className="text-right shrink-0 self-center pl-2">{formatSLA(c.slaDeadline)}</div>
                </div>
              ))}
              {complaints.length === 0 && <div className="text-center py-16 text-slate-400 text-xs font-semibold">No active complaints found.</div>}
            </div>
          </div>

          {/* Details Drawer */}
          {selected && (
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-850 dark:bg-slate-900/30 shadow-[0_4px_25px_rgba(0,0,0,0.02)] space-y-4 relative flex flex-col">
              <button onClick={() => setSelected(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold transition-colors">✕</button>
              <h2 className="text-base font-bold">Incidents Details</h2>
              <img src={selected.image.startsWith("http") ? selected.image : `http://localhost:5000${selected.image}`} alt="" className="h-40 w-full object-cover rounded-xl border border-slate-100 dark:border-slate-850" onError={e => e.target.src = "https://images.unsplash.com/photo-1590086782957-93c06ef217b4?w=400"} />
              
              <div className="text-xs space-y-4 flex-1">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 leading-snug">{selected.title}</h3>
                  <p className="text-slate-500 mt-1.5 leading-relaxed text-[11px] font-medium">{selected.description}</p>
                </div>

                {selected.imageAnalysis && (
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200/50 dark:border-slate-850/60">
                    <div className="font-bold text-[9px] text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-1"><BarChart3 className="h-3.5 w-3.5" /> AI Diagnostic Summary</div>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      <div>Urgency: <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{selected.imageAnalysis.urgencyScore || 5}/10</span></div>
                      <div>Hazard: <span className={`font-extrabold ${selected.imageAnalysis.hazardDetected ? "text-rose-500" : "text-emerald-500"}`}>{selected.imageAnalysis.hazardDetected ? "Yes ⚠️" : "No"}</span></div>
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t border-slate-100 dark:border-slate-850/60 pt-3">
                  <div className="font-bold text-[9px] text-slate-400 uppercase tracking-wider">Activity Log Timeline</div>
                  <div className="space-y-1.5 max-h-[110px] overflow-y-auto pr-1">
                    {selected.logs?.map((l, i) => (
                      <div key={i} className="bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-lg border border-slate-200/40 dark:border-slate-850/40 text-[10px]">
                        <div className="flex justify-between font-bold text-indigo-500 mb-0.5"><span className="capitalize">{l.action}</span><span className="text-slate-400 text-[8px]">{new Date(l.timestamp).toLocaleDateString()}</span></div>
                        <p className="text-slate-600 dark:text-slate-300 leading-normal font-medium">{l.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {user.role === "admin" && (
                  <form onSubmit={e => { e.preventDefault(); handleAction("assign", { workerId: assigneeId }, "Resolver manually assigned") }} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-850/60">
                    <select required className="flex-1 rounded-xl border bg-slate-50/50 px-3 py-2 text-[11px] focus:outline-none dark:border-slate-800 dark:bg-slate-950/40" value={assigneeId} onChange={e => setAssigneeId(e.target.value)}>
                      <option value="">Manual Assign Resolver</option>
                      {staff.map(s => <option key={s._id} value={s._id}>{s.name} ({s.department || "No Department"})</option>)}
                    </select>
                    <button type="submit" disabled={triageLoading} className="bg-indigo-600 text-white font-bold text-[10px] px-3.5 rounded-xl shadow-md shadow-indigo-600/10">Assign</button>
                  </form>
                )}

                {user.role !== "citizen" && (
                  <form onSubmit={e => { e.preventDefault(); handleAction("status", triage, "Triage logs successfully updated") }} className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-850/60">
                    <div className="flex gap-2">
                      <select required className="flex-1 rounded-xl border bg-slate-50/50 px-3 py-2 text-[11px] focus:outline-none dark:border-slate-800 dark:bg-slate-950/40 capitalize" value={triage.status} onChange={e => setTriage(p => ({ ...p, status: e.target.value }))}>
                        {["pending", "assigned", "in_progress", "resolved"].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button type="submit" disabled={triageLoading} className="bg-indigo-600 text-white font-bold text-[10px] px-4 py-2 rounded-xl shadow-md shadow-indigo-600/10">Save Status</button>
                    </div>
                    <input type="text" placeholder="Add resolution comment..." className="w-full rounded-xl border bg-slate-50/50 px-3 py-2 text-[10px] focus:outline-none dark:border-slate-800 dark:bg-slate-950/40 focus:border-indigo-500" value={triage.notes} onChange={e => setTriage(p => ({ ...p, notes: e.target.value }))} />
                  </form>
                )}

              </div>
            </div>
          )}
        </div>
      </div>
    ) : (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 to-emerald-400 bg-clip-text text-transparent">Performance Leaderboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">See how the municipal resolution crews are performing. Ranks are based on total resolved complaints.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {leaderboard.map((item, idx) => (
            <div key={item._id} className="relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-850 dark:bg-slate-900/30 flex flex-col items-center text-center shadow-[0_4px_25px_rgba(0,0,0,0.02)] space-y-4">
              
              {/* Rank badge */}
              <span className={`absolute top-4 right-4 font-extrabold text-[10px] px-2.5 py-1 rounded-lg ${
                idx === 0 ? "bg-amber-500 text-white shadow-md shadow-amber-500/20" :
                idx === 1 ? "bg-slate-350 text-white" :
                idx === 2 ? "bg-amber-700 text-white" : "bg-slate-100 dark:bg-slate-950 text-slate-450"
              }`}>
                Rank #{idx + 1}
              </span>

              {/* Avatar */}
              <img src={item.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${item.name}`} alt="" className="h-16 w-16 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-indigo-500/20" />

              <div>
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">{item.name}</h3>
                <p className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest capitalize mt-1">{item.department || "No Department"}</p>
                <p className="text-slate-400 dark:text-slate-500 text-[10px] mt-0.5">{item.email}</p>
              </div>

              <div className="w-full bg-indigo-500/5 border border-indigo-500/10 rounded-xl py-2 px-3 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Resolved Complaints</span>
                <span className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">{item.resolvedCount || 0} solved</span>
              </div>

            </div>
          ))}
          {leaderboard.length === 0 && (
            <div className="col-span-full text-center py-20 text-slate-400 font-semibold text-xs">No resolver activity logged in the system yet.</div>
          )}
        </div>
      </div>
    )}
      </main>
    </div>
  )
}

export default Dashboard
